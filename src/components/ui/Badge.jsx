import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        critical:
          'bg-[#A3122D] text-white border-[#A3122D] dark:bg-[#9F1239] dark:text-white dark:border-[#BE123C]',
        urgent:
          'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] dark:bg-[#291F0C] dark:text-[#FCD34D] dark:border-[#78350F]',
        normal:
          'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] dark:bg-[#0E2926] dark:text-[#5EEAD4] dark:border-[#115E59]',
        open:
          'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] dark:bg-[#291F0C] dark:text-[#FDE68A] dark:border-[#78350F]',
        matched:
          'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE] dark:bg-[#14223B] dark:text-[#93C5FD] dark:border-[#1E3A8A]',
        in_progress:
          'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE] dark:bg-[#1E1B4B] dark:text-[#C7D2FE] dark:border-[#3730A3]',
        fulfilled:
          'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4] dark:bg-[#0E2926] dark:text-[#5EEAD4] dark:border-[#115E59]',
        expired:
          'bg-[#EAEEF4] text-[#374151] border-[#DDE3EC] dark:bg-[#1A222E] dark:text-[#CBD5E1] dark:border-[#364459]',
        cancelled:
          'bg-[#EAEEF4] text-[#374151] border-[#DDE3EC] dark:bg-[#1A222E] dark:text-[#CBD5E1] dark:border-[#364459]',
        default:
          'bg-[#F4F6F9] text-[#374151] border-[#DDE3EC] dark:bg-[#1A222E] dark:text-[#CBD5E1] dark:border-[#364459]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function Badge({ className, variant, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}
