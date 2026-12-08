import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#A3122D] text-white hover:bg-[#860D23] dark:bg-[#BE123C] dark:hover:bg-[#E11D48]',
        secondary:
          'bg-[#EAEEF4] text-[#111827] border border-[#DDE3EC] hover:bg-[#DFE5EE] dark:bg-[#1A222E] dark:text-[#F3F4F6] dark:border-[#364459] dark:hover:bg-[#222B3A]',
        outline:
          'bg-white text-[#111827] border border-[#C2CBD9] hover:bg-[#F4F6F9] dark:bg-[#131922] dark:text-[#F3F4F6] dark:border-[#364459] dark:hover:bg-[#1A222E]',
        ghost:
          'text-[#374151] hover:bg-[#EAEEF4] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E] dark:hover:text-[#F3F4F6]',
        success:
          'bg-[#0F766E] text-white hover:bg-[#115E59] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]',
        danger:
          'bg-[#B91C1C] text-white hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C]',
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
