namespace ParkourIso
{
    /// <summary>Objetos que o jogador usa apertando o botão de interagir (F / X).</summary>
    public interface IInteractable
    {
        string Prompt { get; }
        void Interact(PlayerController player);
    }
}
