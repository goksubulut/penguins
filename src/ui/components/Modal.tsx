import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { assetUrl } from '../assets/manifest';

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  const frame = assetUrl('modal_frame');
  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
    >
      <motion.div
        className="modal"
        style={
          frame ? { borderImage: `url(${frame}) 96 fill / 48px`, borderStyle: 'solid' } : undefined
        }
        initial={{ scale: 0.85, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
