import classes from "./Modal.module.css";

import Form from "./form/Form";

function Modal({ children, onClose }) {
  const handleClose = (e) => {
    if (e.target.closest("." + classes.modal) !== null) return;
    onClose();
  };

  return (
    <div className={classes.backdrop} onClick={handleClose}>
      <div className={classes.modal}>{children}</div>
    </div>
  );
}

export default Modal;
