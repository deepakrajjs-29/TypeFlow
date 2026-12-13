import { motion, useReducedMotion } from 'framer-motion';

interface AvatarGuideProps {
  message: string;
  size?: 'default' | 'large';
}

/**
 * Displays the supplied transparent PNG avatar alongside a minimal, readable
 * speech bubble. Preserves original aspect ratio and transparency without cropping.
 */
export function AvatarGuide({ message, size = 'default' }: AvatarGuideProps) {
  const prefersReducedMotion = useReducedMotion();
  const isLarge = size === 'large';

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={
        isLarge
          ? 'flex flex-col items-center gap-4 text-center'
          : 'flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4'
      }
      data-testid="avatar-guide"
    >
      <div className="shrink-0">
        <img
          src="/images/avatar.png"
          alt="TypeFlow friendly guide illustration"
          className={
            isLarge
              ? 'h-48 w-auto object-contain select-none sm:h-60 md:h-64'
              : 'h-24 w-auto object-contain select-none sm:h-28'
          }
          draggable={false}
        />
      </div>

      <div className="relative max-w-md rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-xs sm:text-base">
        <p>{message}</p>
      </div>
    </motion.div>
  );
}
