import Link from "next/link";

export function ClassroomPermission() {
  return (
    <p className="mt-4 text-xs text-[#55524a] print:text-black">
      Free for non-commercial educational use. You may print, copy, share and
      adapt this unit for teaching if you credit Mythos Atlas and link to
      mythosatlas.com/teachers. See the{" "}
      <Link href="/terms#classroom-units" className="underline">
        classroom terms
      </Link>
      .
    </p>
  );
}
