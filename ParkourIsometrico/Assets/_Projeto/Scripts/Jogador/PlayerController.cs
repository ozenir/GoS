using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Controle do personagem com mecânicas de parkour:
    /// corrida com aceleração, pulo de altura variável, coyote time, buffer de pulo,
    /// deslizar na parede, pulo na parede, agarrar beirada, escalar, deslizar no chão,
    /// empurrar blocos, interagir e andar sobre plataformas móveis.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        public enum State { Normal, WallSlide, Hanging, Climbing, Sliding }

        public static PlayerController Instance { get; private set; }

        [Header("Corrida")]
        [SerializeField] float runSpeed = 7f;
        [SerializeField] float groundAcceleration = 60f;
        [SerializeField] float groundDeceleration = 70f;
        [SerializeField] float airAcceleration = 25f;
        [Tooltip("Desaceleração no ar sem direcional: baixa para preservar o impulso (sensação de parkour).")]
        [SerializeField] float airDrag = 4f;
        [SerializeField] float turnSpeed = 900f;

        [Header("Pulo")]
        [SerializeField] float jumpHeight = 1.6f;
        [SerializeField] float gravity = 32f;
        [SerializeField] float fallGravityMultiplier = 1.5f;
        [Tooltip("Ao soltar o botão subindo, a velocidade vertical é multiplicada por isso (pulo curto).")]
        [SerializeField] float jumpCutMultiplier = 0.5f;
        [SerializeField] float maxFallSpeed = 25f;
        [SerializeField] float coyoteTime = 0.12f;
        [SerializeField] float jumpBufferTime = 0.15f;

        [Header("Parede")]
        [SerializeField] float wallContactGrace = 0.15f;
        [SerializeField] float wallSlideMaxSpeed = 3f;
        [SerializeField] float wallJumpUpSpeed = 11f;
        [SerializeField] float wallJumpAwaySpeed = 6.5f;
        [Tooltip("Tempo após o pulo na parede em que o controle aéreo fica reduzido.")]
        [SerializeField] float wallJumpControlLock = 0.22f;

        [Header("Beirada")]
        [Tooltip("Altura mínima da beirada, medida a partir dos pés, para conseguir agarrar.")]
        [SerializeField] float ledgeReachMin = 1.3f;
        [Tooltip("Altura máxima da beirada, medida a partir dos pés, para conseguir agarrar.")]
        [SerializeField] float ledgeReachMax = 2.2f;
        [SerializeField] float ledgeCheckDistance = 0.5f;
        [Tooltip("Distância entre o topo da beirada e os pés quando pendurado.")]
        [SerializeField] float hangDepth = 1.85f;
        [SerializeField] float climbDuration = 0.35f;
        [SerializeField] float ledgeRegrabCooldown = 0.35f;

        [Header("Deslize")]
        [SerializeField] float slideSpeed = 11f;
        [SerializeField] float slideDuration = 0.65f;
        [Tooltip("Velocidade mínima do deslize (enquanto houver teto baixo, o personagem continua deslizando).")]
        [SerializeField] float slideMinSpeed = 3.5f;
        [SerializeField] float slideHeight = 0.8f;
        [SerializeField] float slideCooldown = 0.3f;
        [SerializeField] float slideSteering = 1.5f;

        [Header("Interação")]
        [SerializeField] float interactRadius = 1.5f;

        [Header("Segurança")]
        [Tooltip("Abaixo desta altura o jogador volta ao checkpoint.")]
        [SerializeField] float killHeight = -30f;

        [Header("Visual")]
        [SerializeField] Transform visual;

        public State CurrentState => state;
        public Vector3 Velocity => velocity;
        public bool IsGrounded => controller != null && controller.enabled && controller.isGrounded;
        public IInteractable NearbyInteractable { get; private set; }

        CharacterController controller;
        State state = State.Normal;
        Vector3 velocity;
        Vector3 moveInput;

        float lastGroundedTime = -10f;
        float lastJumpPressedTime = -10f;
        bool jumpCutAvailable;
        bool wasGrounded;

        float lastWallTime = -10f;
        Vector3 wallNormal;
        float wallJumpLockUntil;

        // Beirada / escalada
        Transform ledge;
        Vector3 hangLocalPos;
        Vector3 hangLocalNormal;
        Vector3 climbLocalTarget;
        float ledgeCooldownUntil;
        float climbTimer;

        // Deslize
        float slideTimer;
        float slideCooldownUntil;
        Vector3 slideDir;
        float standHeight;

        // Plataformas móveis
        Transform groundThisMove;
        Transform attachedTo;
        Vector3 attachedLocalPos;

        // Checkpoint
        Vector3 spawnPosition;
        Quaternion spawnRotation;

        // Visual
        Vector3 visualBaseScale = Vector3.one;
        Vector3 visualScale = Vector3.one;

        readonly Collider[] overlapBuffer = new Collider[16];

        const float GroundedStickVelocity = -2f;

        void Awake()
        {
            Instance = this;
            controller = GetComponent<CharacterController>();
            standHeight = controller.height;
            spawnPosition = transform.position;
            spawnRotation = transform.rotation;
            if (visual == null) visual = transform.Find("Visual");
            if (visual != null) visualBaseScale = visualScale = visual.localScale;

            // A camada "Ignore Raycast" evita que os raios de detecção acertem o próprio jogador.
            SetLayerRecursively(transform, 2);
        }

        void OnEnable() => GameEvents.LevelReset += Respawn;
        void OnDisable() => GameEvents.LevelReset -= Respawn;

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            if (GameInput.ResetPressed)
            {
                GameEvents.RequestLevelReset();
                return;
            }

            Physics.SyncTransforms();
            if (GameInput.JumpPressed) lastJumpPressedTime = Time.time;
            moveInput = ReadCameraRelativeInput();

            bool groundedAtStart = IsGrounded;
            FollowAttachment();

            switch (state)
            {
                case State.Normal:
                case State.WallSlide:
                    UpdateNormal(groundedAtStart, dt);
                    break;
                case State.Sliding:
                    UpdateSlide(groundedAtStart, dt);
                    break;
                case State.Hanging:
                    UpdateHang();
                    break;
                case State.Climbing:
                    UpdateClimb(dt);
                    break;
            }

            UpdateInteraction();
            UpdateAttachment();
            UpdateVisual(dt);

            if (transform.position.y < killHeight) Respawn();
        }

        // ---------------------------------------------------------------- Movimento básico

        void UpdateNormal(bool grounded, float dt)
        {
            if (grounded)
            {
                lastGroundedTime = Time.time;
                if (!wasGrounded && velocity.y < -6f) Squash(new Vector3(1.2f, 0.75f, 1.2f));
            }
            wasGrounded = grounded;

            // Deslize
            Vector3 horizontal = new Vector3(velocity.x, 0f, velocity.z);
            if (grounded && GameInput.SlidePressed && Time.time >= slideCooldownUntil)
            {
                Vector3 dir = moveInput.sqrMagnitude > 0.04f ? moveInput.normalized : transform.forward;
                StartSlide(dir, Mathf.Max(slideSpeed, horizontal.magnitude));
                return;
            }

            // Velocidade horizontal
            bool locked = Time.time < wallJumpLockUntil;
            Vector3 targetVelocity = moveInput * runSpeed;
            float accel;
            if (grounded) accel = moveInput.sqrMagnitude > 0.01f ? groundAcceleration : groundDeceleration;
            else accel = moveInput.sqrMagnitude > 0.01f ? airAcceleration : airDrag;
            if (locked) accel *= 0.15f;
            if (!grounded && moveInput.sqrMagnitude <= 0.01f) targetVelocity = Vector3.zero;
            horizontal = Vector3.MoveTowards(horizontal, targetVelocity, accel * dt);

            // Pulo (chão, coyote time e parede)
            bool jumpBuffered = Time.time - lastJumpPressedTime <= jumpBufferTime;
            bool canGroundJump = grounded || Time.time - lastGroundedTime <= coyoteTime;
            bool touchingWall = !grounded && Time.time - lastWallTime <= wallContactGrace;

            if (jumpBuffered && canGroundJump)
            {
                velocity.y = JumpVelocity(jumpHeight);
                ConsumeJump();
                jumpCutAvailable = true;
                grounded = false;
                Squash(new Vector3(0.8f, 1.25f, 0.8f));
            }
            else if (jumpBuffered && touchingWall)
            {
                horizontal = wallNormal * wallJumpAwaySpeed;
                velocity.y = wallJumpUpSpeed;
                ConsumeJump();
                jumpCutAvailable = false;
                lastWallTime = -10f;
                wallJumpLockUntil = Time.time + wallJumpControlLock;
                transform.rotation = Quaternion.LookRotation(wallNormal, Vector3.up);
                state = State.Normal;
                Squash(new Vector3(0.8f, 1.25f, 0.8f));
            }

            // Pulo variável: soltar o botão corta a subida
            if (jumpCutAvailable && velocity.y > 0f && !GameInput.JumpHeld)
            {
                velocity.y *= jumpCutMultiplier;
                jumpCutAvailable = false;
            }

            // Gravidade
            if (grounded && velocity.y <= 0f)
            {
                velocity.y = GroundedStickVelocity;
                jumpCutAvailable = false;
            }
            else
            {
                float g = gravity * (velocity.y < 0f ? fallGravityMultiplier : 1f);
                velocity.y -= g * dt;
            }

            // Deslizar na parede
            bool pressingIntoWall = Time.time - lastWallTime <= 0.05f && Vector3.Dot(moveInput, -wallNormal) > 0.3f;
            if (!grounded && velocity.y < 0f && pressingIntoWall)
            {
                state = State.WallSlide;
                velocity.y = Mathf.Max(velocity.y, -wallSlideMaxSpeed);
            }
            else
            {
                state = State.Normal;
            }

            velocity.y = Mathf.Max(velocity.y, -maxFallSpeed);
            velocity.x = horizontal.x;
            velocity.z = horizontal.z;

            // Rotação
            Vector3 face = locked ? horizontal : moveInput;
            if (state == State.WallSlide) face = -wallNormal;
            RotateTowards(face, dt);

            Move(velocity * dt);

            // Agarrar beirada depois de mover
            if (!IsGrounded && velocity.y <= 1.5f && Time.time >= ledgeCooldownUntil)
                TryGrabLedge();
        }

        float JumpVelocity(float height) => Mathf.Sqrt(2f * gravity * height);

        void ConsumeJump()
        {
            lastJumpPressedTime = -10f;
            lastGroundedTime = -10f;
        }

        void Move(Vector3 delta)
        {
            groundThisMove = null;
            CollisionFlags flags = controller.Move(delta);
            if ((flags & CollisionFlags.Above) != 0 && velocity.y > 0f) velocity.y = 0f;
        }

        void RotateTowards(Vector3 direction, float dt)
        {
            direction.y = 0f;
            if (direction.sqrMagnitude < 0.01f) return;
            Quaternion target = Quaternion.LookRotation(direction.normalized, Vector3.up);
            transform.rotation = Quaternion.RotateTowards(transform.rotation, target, turnSpeed * dt);
        }

        Vector3 ReadCameraRelativeInput()
        {
            Vector2 raw = GameInput.Move;
            float yaw = IsometricCamera.Main != null
                ? IsometricCamera.Main.InputYaw
                : (Camera.main != null ? Camera.main.transform.eulerAngles.y : 0f);
            return Quaternion.Euler(0f, yaw, 0f) * new Vector3(raw.x, 0f, raw.y);
        }

        void OnControllerColliderHit(ControllerColliderHit hit)
        {
            if (hit.normal.y > 0.65f)
            {
                groundThisMove = hit.collider.transform;
                return;
            }

            if (Mathf.Abs(hit.normal.y) > 0.3f) return;

            Vector3 n = new Vector3(hit.normal.x, 0f, hit.normal.z).normalized;

            if (!controller.isGrounded)
            {
                lastWallTime = Time.time;
                wallNormal = n;
            }
            else if (state == State.Normal && hit.collider.TryGetComponent(out PushableBlock block)
                     && Vector3.Dot(moveInput, -n) > 0.6f)
            {
                block.ReceivePush(-n);
            }
        }

        // ---------------------------------------------------------------- Beirada e escalada

        void TryGrabLedge()
        {
            Vector3 forward = transform.forward;
            forward.y = 0f;
            if (forward.sqrMagnitude < 0.01f) return;
            forward.Normalize();

            Vector3 feet = transform.position;
            float reach = controller.radius + ledgeCheckDistance;

            // 1) Tem parede na frente, logo abaixo da altura mínima de alcance?
            Vector3 chest = feet + Vector3.up * (ledgeReachMin - 0.15f);
            if (!Physics.Raycast(chest, forward, out RaycastHit wallHit, reach, Physics.DefaultRaycastLayers, QueryTriggerInteraction.Ignore))
                return;
            if (Mathf.Abs(wallHit.normal.y) > 0.3f) return;
            Vector3 normal = new Vector3(wallHit.normal.x, 0f, wallHit.normal.z).normalized;

            // 2) A parede termina dentro do alcance das mãos? Procura o topo de cima para baixo.
            Vector3 topOrigin = wallHit.point - normal * 0.25f;
            topOrigin.y = feet.y + ledgeReachMax + 0.3f;
            if (Physics.CheckSphere(topOrigin, 0.05f, Physics.DefaultRaycastLayers, QueryTriggerInteraction.Ignore)) return;
            float downDistance = ledgeReachMax + 0.3f - ledgeReachMin + 0.15f;
            if (!Physics.Raycast(topOrigin, Vector3.down, out RaycastHit topHit, downDistance, Physics.DefaultRaycastLayers, QueryTriggerInteraction.Ignore))
                return;
            if (topHit.normal.y < 0.7f) return;

            float ledgeHeight = topHit.point.y - feet.y;
            if (ledgeHeight < ledgeReachMin || ledgeHeight > ledgeReachMax) return;

            // 3) Posição pendurado e destino da escalada
            Vector3 hangPos = wallHit.point + normal * (controller.radius + 0.02f);
            hangPos.y = topHit.point.y - hangDepth;
            Vector3 climbPos = new Vector3(wallHit.point.x, topHit.point.y + 0.05f, wallHit.point.z) - normal * (controller.radius + 0.2f);

            ledge = topHit.collider.transform;
            hangLocalPos = ledge.InverseTransformPoint(hangPos);
            hangLocalNormal = ledge.InverseTransformDirection(normal);
            climbLocalTarget = ledge.InverseTransformPoint(climbPos);

            state = State.Hanging;
            velocity = Vector3.zero;
            jumpCutAvailable = false;
            controller.enabled = false;
            transform.SetPositionAndRotation(hangPos, Quaternion.LookRotation(-normal, Vector3.up));
            attachedTo = null;
            Squash(new Vector3(0.9f, 1.15f, 0.9f));
        }

        void UpdateHang()
        {
            if (ledge == null)
            {
                ReleaseLedge();
                return;
            }

            transform.position = ledge.TransformPoint(hangLocalPos);
            Vector3 normal = ledge.TransformDirection(hangLocalNormal);
            normal.y = 0f;
            normal.Normalize();
            transform.rotation = Quaternion.LookRotation(-normal, Vector3.up);

            float toward = Vector3.Dot(moveInput, -normal);
            bool jumpBuffered = Time.time - lastJumpPressedTime <= jumpBufferTime;

            if (jumpBuffered && toward < -0.5f)
            {
                // Salto para trás, para longe da parede
                ConsumeJump();
                ReleaseLedge();
                velocity = normal * wallJumpAwaySpeed + Vector3.up * wallJumpUpSpeed * 0.9f;
                wallJumpLockUntil = Time.time + wallJumpControlLock;
                transform.rotation = Quaternion.LookRotation(normal, Vector3.up);
                return;
            }

            if (GameInput.SlidePressed)
            {
                ReleaseLedge();
                return;
            }

            if ((jumpBuffered || toward > 0.6f) && CanStandAt(ledge.TransformPoint(climbLocalTarget)))
            {
                ConsumeJump();
                state = State.Climbing;
                climbTimer = 0f;
            }
        }

        void UpdateClimb(float dt)
        {
            if (ledge == null)
            {
                ReleaseLedge();
                return;
            }

            climbTimer += dt / climbDuration;
            Vector3 start = ledge.TransformPoint(hangLocalPos);
            Vector3 end = ledge.TransformPoint(climbLocalTarget);
            Vector3 mid = new Vector3(start.x, end.y, start.z);

            const float upPortion = 0.6f;
            if (climbTimer < upPortion)
                transform.position = Vector3.Lerp(start, mid, Smooth(climbTimer / upPortion));
            else
                transform.position = Vector3.Lerp(mid, end, Smooth((climbTimer - upPortion) / (1f - upPortion)));

            if (climbTimer >= 1f)
            {
                transform.position = end;
                ReleaseLedge();
                lastGroundedTime = Time.time;
                velocity = new Vector3(0f, GroundedStickVelocity, 0f);
            }
        }

        void ReleaseLedge()
        {
            state = State.Normal;
            ledge = null;
            controller.enabled = true;
            ledgeCooldownUntil = Time.time + ledgeRegrabCooldown;
            velocity = Vector3.zero;
            wasGrounded = false;
        }

        static float Smooth(float t)
        {
            t = Mathf.Clamp01(t);
            return t * t * (3f - 2f * t);
        }

        // ---------------------------------------------------------------- Deslize

        void StartSlide(Vector3 direction, float speed)
        {
            state = State.Sliding;
            slideTimer = 0f;
            slideDir = direction;
            SetControllerHeight(slideHeight);
            velocity = slideDir * speed + Vector3.up * GroundedStickVelocity;
            transform.rotation = Quaternion.LookRotation(slideDir, Vector3.up);
        }

        void UpdateSlide(bool grounded, float dt)
        {
            if (grounded) lastGroundedTime = Time.time;
            slideTimer += dt;

            float t = slideTimer / slideDuration;
            float speed = t < 1f ? Mathf.Lerp(slideSpeed, slideMinSpeed, t * t) : slideMinSpeed;

            if (moveInput.sqrMagnitude > 0.04f)
                slideDir = Vector3.RotateTowards(slideDir, moveInput.normalized, slideSteering * dt, 0f);

            bool canStand = CanStandAt(transform.position);
            bool jumpBuffered = Time.time - lastJumpPressedTime <= jumpBufferTime;
            bool canJump = grounded || Time.time - lastGroundedTime <= coyoteTime;

            if (canStand && jumpBuffered && canJump)
            {
                // Pulo saindo do deslize: mantém o impulso
                EndSlide();
                velocity = slideDir * speed;
                velocity.y = JumpVelocity(jumpHeight);
                ConsumeJump();
                jumpCutAvailable = true;
                Move(velocity * dt);
                return;
            }

            bool fellOff = !grounded && Time.time - lastGroundedTime > coyoteTime;
            if (canStand && (t >= 1f || fellOff))
            {
                EndSlide();
                velocity = new Vector3(slideDir.x * speed, velocity.y, slideDir.z * speed);
                UpdateNormal(grounded, dt);
                return;
            }

            velocity.x = slideDir.x * speed;
            velocity.z = slideDir.z * speed;
            velocity.y = grounded ? GroundedStickVelocity : Mathf.Max(velocity.y - gravity * fallGravityMultiplier * dt, -maxFallSpeed);
            transform.rotation = Quaternion.LookRotation(slideDir, Vector3.up);
            Move(velocity * dt);
        }

        void EndSlide()
        {
            state = State.Normal;
            SetControllerHeight(standHeight);
            slideCooldownUntil = Time.time + slideCooldown;
        }

        void SetControllerHeight(float height)
        {
            controller.height = height;
            controller.center = new Vector3(0f, height * 0.5f, 0f);
        }

        bool CanStandAt(Vector3 feet)
        {
            float r = controller.radius * 0.95f;
            Vector3 bottom = feet + Vector3.up * (r + 0.05f);
            Vector3 top = feet + Vector3.up * (standHeight - r);
            int count = Physics.OverlapCapsuleNonAlloc(bottom, top, r, overlapBuffer, Physics.DefaultRaycastLayers, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < count; i++)
            {
                if (overlapBuffer[i] != controller) return false;
            }
            return true;
        }

        // ---------------------------------------------------------------- Plataformas móveis

        void FollowAttachment()
        {
            if (attachedTo == null || !controller.enabled) return;
            Vector3 delta = attachedTo.TransformPoint(attachedLocalPos) - transform.position;
            if (delta.sqrMagnitude > 1e-8f) controller.Move(delta);
        }

        void UpdateAttachment()
        {
            attachedTo = controller.enabled && controller.isGrounded ? groundThisMove : null;
            if (attachedTo != null) attachedLocalPos = attachedTo.InverseTransformPoint(transform.position);
        }

        // ---------------------------------------------------------------- Interação

        void UpdateInteraction()
        {
            NearbyInteractable = null;
            if (state != State.Normal) return;

            Vector3 center = transform.position + Vector3.up * 0.9f;
            int count = Physics.OverlapSphereNonAlloc(center, interactRadius, overlapBuffer, ~0, QueryTriggerInteraction.Collide);
            float best = float.MaxValue;
            for (int i = 0; i < count; i++)
            {
                var interactable = overlapBuffer[i].GetComponentInParent<IInteractable>();
                if (interactable == null) continue;
                float d = (overlapBuffer[i].transform.position - center).sqrMagnitude;
                if (d < best)
                {
                    best = d;
                    NearbyInteractable = interactable;
                }
            }

            if (NearbyInteractable != null && GameInput.InteractPressed)
                NearbyInteractable.Interact(this);
        }

        // ---------------------------------------------------------------- Checkpoint / respawn

        public void SetCheckpoint(Vector3 position, Quaternion rotation)
        {
            spawnPosition = position;
            spawnRotation = rotation;
        }

        public void Respawn()
        {
            if (state == State.Sliding) EndSlide();
            state = State.Normal;
            ledge = null;
            attachedTo = null;
            velocity = Vector3.zero;
            SetControllerHeight(standHeight);
            controller.enabled = false;
            transform.SetPositionAndRotation(spawnPosition, spawnRotation);
            controller.enabled = true;
            if (IsometricCamera.Main != null) IsometricCamera.Main.SnapToTarget();
        }

        // ---------------------------------------------------------------- Visual

        void Squash(Vector3 factor) => visualScale = Vector3.Scale(visualBaseScale, factor);

        void UpdateVisual(float dt)
        {
            if (visual == null) return;
            Vector3 baseScale = visualBaseScale;
            if (state == State.Sliding) baseScale.y *= slideHeight / standHeight;
            visualScale = Vector3.Lerp(visualScale, baseScale, 1f - Mathf.Exp(-14f * dt));
            visual.localScale = visualScale;
        }

        static void SetLayerRecursively(Transform t, int layer)
        {
            t.gameObject.layer = layer;
            foreach (Transform child in t) SetLayerRecursively(child, layer);
        }

        void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.cyan;
            Gizmos.DrawWireSphere(transform.position + Vector3.up * 0.9f, interactRadius);
        }
    }
}
