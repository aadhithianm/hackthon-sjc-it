import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#A3122D] text-white hover:bg-[#860D23]',
        secondary: 'bg-[#EAEEF4] text-[#111827] border border-[#DDE3EC] hover:bg-[#DFE5EE]',
        outline: 'bg-white text-[#111827] border border-[#C2CBD9] hover:bg-[#F4F6F9]',
        ghost: 'text-[#374151] hover:bg-[#EAEEF4] hover:text-[#111827]',
        success: 'bg-[#0F766E] text-white hover:bg-[#115E59]',
        danger: 'bg-[#B91C1C] text-white hover:bg-[#991B1B]',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export function Button({ className, variant, size, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
