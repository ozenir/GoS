using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace ParkourIso
{
    /// <summary>
    /// Ponto único de leitura de controles (teclado e gamepad).
    /// Funciona com o Input System novo (se estiver ativo no projeto) ou com o Input Manager antigo,
    /// então o projeto roda sem precisar configurar nada.
    ///
    /// Teclado:  WASD/Setas mover · Espaço pular · Ctrl/C deslizar · F interagir · Q/E girar câmera · R reiniciar
    /// Gamepad:  Analógico mover · A pular · B deslizar · X interagir · LB/RB girar câmera · Select reiniciar
    /// </summary>
    public static class GameInput
    {
#if ENABLE_INPUT_SYSTEM
        static InputAction move, jump, slide, interact, camLeft, camRight, reset;
        static bool initialized;

        static void Init()
        {
            if (initialized) return;
            initialized = true;

            move = new InputAction("Mover", InputActionType.Value, expectedControlType: "Vector2");
            move.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/w").With("Down", "<Keyboard>/s")
                .With("Left", "<Keyboard>/a").With("Right", "<Keyboard>/d");
            move.AddCompositeBinding("2DVector")
                .With("Up", "<Keyboard>/upArrow").With("Down", "<Keyboard>/downArrow")
                .With("Left", "<Keyboard>/leftArrow").With("Right", "<Keyboard>/rightArrow");
            move.AddBinding("<Gamepad>/leftStick");

            jump = Button("Pular", "<Keyboard>/space", "<Gamepad>/buttonSouth");
            slide = Button("Deslizar", "<Keyboard>/leftCtrl", "<Keyboard>/c", "<Gamepad>/buttonEast");
            interact = Button("Interagir", "<Keyboard>/f", "<Gamepad>/buttonWest");
            camLeft = Button("CameraEsquerda", "<Keyboard>/q", "<Gamepad>/leftShoulder");
            camRight = Button("CameraDireita", "<Keyboard>/e", "<Gamepad>/rightShoulder");
            reset = Button("Reiniciar", "<Keyboard>/r", "<Gamepad>/select");

            move.Enable();
        }

        static InputAction Button(string name, params string[] bindings)
        {
            var action = new InputAction(name, InputActionType.Button);
            foreach (var b in bindings) action.AddBinding(b);
            action.Enable();
            return action;
        }

        public static Vector2 Move { get { Init(); return Vector2.ClampMagnitude(move.ReadValue<Vector2>(), 1f); } }
        public static bool JumpPressed { get { Init(); return jump.WasPressedThisFrame(); } }
        public static bool JumpHeld { get { Init(); return jump.IsPressed(); } }
        public static bool SlidePressed { get { Init(); return slide.WasPressedThisFrame(); } }
        public static bool InteractPressed { get { Init(); return interact.WasPressedThisFrame(); } }
        public static bool CameraLeftPressed { get { Init(); return camLeft.WasPressedThisFrame(); } }
        public static bool CameraRightPressed { get { Init(); return camRight.WasPressedThisFrame(); } }
        public static bool ResetPressed { get { Init(); return reset.WasPressedThisFrame(); } }
#else
        public static Vector2 Move =>
            Vector2.ClampMagnitude(new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")), 1f);
        public static bool JumpPressed => Input.GetButtonDown("Jump");
        public static bool JumpHeld => Input.GetButton("Jump");
        public static bool SlidePressed =>
            Input.GetKeyDown(KeyCode.LeftControl) || Input.GetKeyDown(KeyCode.C) || Input.GetKeyDown(KeyCode.JoystickButton1);
        public static bool InteractPressed => Input.GetKeyDown(KeyCode.F) || Input.GetKeyDown(KeyCode.JoystickButton2);
        public static bool CameraLeftPressed => Input.GetKeyDown(KeyCode.Q) || Input.GetKeyDown(KeyCode.JoystickButton4);
        public static bool CameraRightPressed => Input.GetKeyDown(KeyCode.E) || Input.GetKeyDown(KeyCode.JoystickButton5);
        public static bool ResetPressed => Input.GetKeyDown(KeyCode.R) || Input.GetKeyDown(KeyCode.JoystickButton6);
#endif
    }
}
