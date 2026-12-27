import { useRouter } from "next/navigation";

export function YearFilter({ year, years }: { year?: string; years?: number[] }) {
  const router = useRouter();
  const show = (next: string) =>
    router.replace(`/workouts?tab=runs${next && `&year=${next}`}`, { scroll: false });
  return (
    <label>
      Year{" "}
      <select value={year ?? ""} onChange={(event) => show(event.target.value)}>
        <option value="">All years</option>
        {(years ?? (year ? [Number(year)] : [])).map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
