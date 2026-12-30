import type { Dictionary } from '@/i18n';

const sizes = [['width',105,405], ['aspectRatio',20,95], ['diameter',10,30]] as const;

export function SizeFields({dict, draft, change}: {
  dict: Dictionary;
  draft?: Record<string,string>;
  change?: (key:string,value:string)=>void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {sizes.map(([name,min,max]) => (
        <label key={name} className="flex min-w-0 flex-col justify-end">
          <span className="mb-1.5 text-xs font-medium text-ink-muted sm:text-sm">{dict.filters[name]}</span>
          <input type="number" inputMode="numeric" name={name} min={min} max={max}
            className="field min-w-0 !px-2 text-center tabular-nums"
            {...(draft && change ? {value:draft[name] ?? '',onChange:(e:React.ChangeEvent<HTMLInputElement>)=>change(name,e.target.value)} : {})} />
        </label>
      ))}
    </div>
  );
}
