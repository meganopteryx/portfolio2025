import Button from './Button';
import { ModalProvider } from './modal/ModalContext';
import useModal from './modal/useModal';
import ContactModal from './modal/dialogs/ContactModal';

function ContactButtonInner() {
  const { openModal } = useModal();

  return (
    <Button variant="secondary" className="siteFooter-button" onClick={() => openModal(<ContactModal />)}>
      Contact me
    </Button>
  );
}

// React island: each island that opens a modal brings its own ModalProvider.
export default function ContactButton() {
  return (
    <ModalProvider>
      <ContactButtonInner />
    </ModalProvider>
  );
}
