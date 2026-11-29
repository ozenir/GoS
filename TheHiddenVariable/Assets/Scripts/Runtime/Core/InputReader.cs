using HiddenVariable.Gameplay;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM && HV_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace HiddenVariable.Runtime
{
    /// <summary>Intenções do jogador num frame (independe do dispositivo).</summary>
    public struct InputFrame
    {
        public Direction? Move;      // WASD / setas (com repetição ao segurar)
        public bool TurnOnly;        // Shift segurado: só vira
        public bool Interact;        // Espaço
        public bool Undo;            // Z
        public bool Restart;         // R
        public bool Menu;            // Esc
        public bool Hint;            // H
        public int SlotPressed;      // 1..8 → 0..7 ; -1 nenhum
        public bool PointerDown;     // clique
        public bool PointerUp;
        public bool PointerHeld;
        public Vector2 PointerPosition;
    }

    /// <summary>
    /// Leitura de teclado e mouse (GDD 11.1). Funciona com o Input System novo (padrão na Unity 6)
    /// ou com o Input Manager antigo. Toque pode ser adicionado depois sem mudar o resto do jogo.
    /// </summary>
    public sealed class InputReader
    {
        private Direction? _heldDirection;
        private float _nextRepeat;
        private readonly float _repeatDelay;

        public InputReader(float repeatDelay) { _repeatDelay = repeatDelay; }

        public InputFrame Read()
        {
            var f = new InputFrame { SlotPressed = -1 };
#if ENABLE_INPUT_SYSTEM && HV_INPUT_SYSTEM
            var kb = Keyboard.current;
            var mouse = Mouse.current;
            if (kb != null)
            {
                f.Move = Repeat(
                    kb.wKey.isPressed || kb.upArrowKey.isPressed ? Direction.Up :
                    kb.sKey.isPressed || kb.downArrowKey.isPressed ? Direction.Down :
                    kb.aKey.isPressed || kb.leftArrowKey.isPressed ? Direction.Left :
                    kb.dKey.isPressed || kb.rightArrowKey.isPressed ? Direction.Right : (Direction?)null);
                f.TurnOnly = kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed;
                f.Interact = kb.spaceKey.wasPressedThisFrame || kb.enterKey.wasPressedThisFrame;
                f.Undo = kb.zKey.wasPressedThisFrame || kb.backspaceKey.wasPressedThisFrame;
                f.Restart = kb.rKey.wasPressedThisFrame;
                f.Menu = kb.escapeKey.wasPressedThisFrame;
                f.Hint = kb.hKey.wasPressedThisFrame;
                if (kb.digit1Key.wasPressedThisFrame) f.SlotPressed = 0;
                else if (kb.digit2Key.wasPressedThisFrame) f.SlotPressed = 1;
                else if (kb.digit3Key.wasPressedThisFrame) f.SlotPressed = 2;
                else if (kb.digit4Key.wasPressedThisFrame) f.SlotPressed = 3;
                else if (kb.digit5Key.wasPressedThisFrame) f.SlotPressed = 4;
                else if (kb.digit6Key.wasPressedThisFrame) f.SlotPressed = 5;
                else if (kb.digit7Key.wasPressedThisFrame) f.SlotPressed = 6;
                else if (kb.digit8Key.wasPressedThisFrame) f.SlotPressed = 7;
            }
            if (mouse != null)
            {
                f.PointerPosition = mouse.position.ReadValue();
                f.PointerDown = mouse.leftButton.wasPressedThisFrame;
                f.PointerUp = mouse.leftButton.wasReleasedThisFrame;
                f.PointerHeld = mouse.leftButton.isPressed;
            }
#elif ENABLE_LEGACY_INPUT_MANAGER
            f.Move = Repeat(
                Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow) ? Direction.Up :
                Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow) ? Direction.Down :
                Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? Direction.Left :
                Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? Direction.Right : (Direction?)null);
            f.TurnOnly = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            f.Interact = Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.Return);
            f.Undo = Input.GetKeyDown(KeyCode.Z) || Input.GetKeyDown(KeyCode.Backspace);
            f.Restart = Input.GetKeyDown(KeyCode.R);
            f.Menu = Input.GetKeyDown(KeyCode.Escape);
            f.Hint = Input.GetKeyDown(KeyCode.H);
            for (int i = 0; i < 8; i++) if (Input.GetKeyDown(KeyCode.Alpha1 + i)) { f.SlotPressed = i; break; }
            f.PointerPosition = Input.mousePosition;
            f.PointerDown = Input.GetMouseButtonDown(0);
            f.PointerUp = Input.GetMouseButtonUp(0);
            f.PointerHeld = Input.GetMouseButton(0);
#endif
            return f;
        }

        /// <summary>Primeiro toque move na hora; segurando, repete a cada <see cref="_repeatDelay"/>.</summary>
        private Direction? Repeat(Direction? pressed)
        {
            if (pressed == null) { _heldDirection = null; return null; }
            float now = Time.unscaledTime;
            if (_heldDirection != pressed)
            {
                _heldDirection = pressed;
                _nextRepeat = now + _repeatDelay * 1.6f;
                return pressed;
            }
            if (_repeatDelay > 0f && now >= _nextRepeat)
            {
                _nextRepeat = now + _repeatDelay;
                return pressed;
            }
            return null;
        }
    }
}
