import { motion } from 'framer-motion';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <motion.div
      className="inline-flex items-center gap-2.5 select-none group"
      whileHover="hover"
      initial="rest"
    >
      {/* Símbolo colorido da cana-de-açúcar diretamente no header, sem box */}
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 shrink-0 overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Folha esquerda */}
        <motion.path
          d="M24 31C18 22 10 21 6 26C12 25 18 27 23 34Z"
          fill="#B7CC49"
          stroke="#18181B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ originX: '24px', originY: '32px' }}
          animate={{ rotate: [0, -3.5, 0, 2, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          variants={{
            hover: { rotate: -10, transition: { type: 'spring', stiffness: 260, damping: 12 } },
          }}
        />

        {/* Folha superior direita */}
        <motion.path
          d="M40 26C45 19 51 15 56 15C51 19 46 23 41 29Z"
          fill="#B7CC49"
          stroke="#18181B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ originX: '40px', originY: '27px' }}
          animate={{ rotate: [0, 3.5, 0, -2, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          variants={{
            hover: { rotate: 11, transition: { type: 'spring', stiffness: 260, damping: 12 } },
          }}
        />

        {/* Folha inferior direita */}
        <motion.path
          d="M41 37C47 32 54 33 57 39C52 37 46 37 41 41Z"
          fill="#A2B933"
          stroke="#18181B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ originX: '41px', originY: '39px' }}
          animate={{ rotate: [0, 3, 0, -2.5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          variants={{
            hover: { rotate: 8, transition: { type: 'spring', stiffness: 260, damping: 12 } },
          }}
        />

        {/* Colmo traseiro colorido */}
        <motion.g
          variants={{
            hover: { y: -1.5, transition: { type: 'spring', stiffness: 300, damping: 15 } },
          }}
        >
          <rect
            x="25"
            y="10"
            width="7.5"
            height="42"
            rx="3"
            fill="#F3D2A2"
            stroke="#18181B"
            strokeWidth="2.2"
          />
          <ellipse cx="28.75" cy="11.5" rx="3.4" ry="1.8" fill="#FAF0DC" stroke="#18181B" strokeWidth="1.8" />
          <path d="M25.5 23H32M25.5 34H32M25.5 44H32" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </motion.g>

        {/* Colmo frontal colorido */}
        <motion.g
          variants={{
            hover: { y: -0.5, transition: { type: 'spring', stiffness: 300, damping: 15 } },
          }}
        >
          <rect
            x="34.5"
            y="16"
            width="7.5"
            height="39"
            rx="3"
            fill="#EFC588"
            stroke="#18181B"
            strokeWidth="2.2"
          />
          <ellipse cx="38.25" cy="17.5" rx="3.4" ry="1.8" fill="#FAF0DC" stroke="#18181B" strokeWidth="1.8" />
          <path d="M35 28H41.5M35 38.5H41.5M35 48H41.5" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </motion.g>
      </svg>

      {!compact && (
        <div className="leading-none">
          <div className="font-display text-base sm:text-[18px] font-extrabold tracking-[0.14em] text-[#18181B]">
            CACHAÇA
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.24em] text-[#52525B]">
            <span>RESEARCH GROUP</span>
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#B7CC49] ring-1 ring-[#18181B]" />
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function EmptyCaneIllustration() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#F4F8E4]"
    >
      <svg viewBox="0 0 80 80" className="h-14 w-14" fill="none">
        <path
          d="M28 52C21 44 13 44 10 49C16 48 22 49 27 55Z"
          fill="#B7CC49"
          stroke="#18181B"
          strokeWidth="2.2"
        />
        <rect x="31" y="22" width="9" height="42" rx="3.5" fill="#F3D2A2" stroke="#18181B" strokeWidth="2.4" />
        <path d="M31.5 34H39.5M31.5 47H39.5" stroke="#18181B" strokeWidth="2.2" />
        <circle cx="52" cy="34" r="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.4" />
        <path d="M59.5 41.5L67 49" stroke="#18181B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </motion.div>
  );
}
