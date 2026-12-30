import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import ProfileCard from './ProfileCard'
import Modal from './ui/Modal'

/* ============================================================
   Carta flutuante do perfil
   ------------------------------------------------------------
   Um botão pequeno, no canto inferior, que abre a carta do
   utilizador numa janela acessível (Escape, foco preso, etc.).
   Serve tanto o próprio perfil como o perfil público.
   ============================================================ */

export default function CartaDoPerfil({ perfil = {}, jogos = null }) {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button
        type="button"
        className="carta-flutuante"
        onClick={() => setAberto(true)}
        aria-label="Ver carta"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        title="Ver carta"
      >
        <CreditCard className="h-4 w-4" aria-hidden="true" />
        <span>Carta</span>
      </button>

      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        label={`Carta de ${perfil.username || 'membro'}`}
        className="carta-modal-box carta-modal-box--perfil"
      >
        <div className="carta-perfil-modal">
          <ProfileCard
            perfil={perfil}
            variant={perfil.card_style || 'padrao'}
            jogos={jogos}
            className="w-full"
          />
        </div>
      </Modal>
    </>
  )
}
