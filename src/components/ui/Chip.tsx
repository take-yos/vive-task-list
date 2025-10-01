interface ChipProps {
  label: string;
  tone?: 'default' | 'warning';
}

export function Chip({ label, tone = 'default' }: ChipProps) {
  const className = tone === 'warning'
    ? 'rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-200'
    : 'rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200';

  return <span className={className}>{label}</span>;
}
