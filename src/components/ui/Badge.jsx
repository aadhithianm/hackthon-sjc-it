import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        critical: 'bg-[#A3122D] text-white border-[#A3122D]',
        urgent: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
        normal: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
        open: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        matched: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
        in_progress: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
        fulfilled: 'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4]',
        expired: 'bg-[#EAEEF4] text-[#374151] border-[#DDE3EC]',
        cancelled: 'bg-[#EAEEF4] text-[#374151] border-[#DDE3EC]',
        default: 'bg-[#F4F6F9] text-[#374151] border-[#DDE3EC]',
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
