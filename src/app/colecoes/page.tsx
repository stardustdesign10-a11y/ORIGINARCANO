import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Coleções" phase={2} items={["As coleções serão reveladas no lançamento."]} />
    </div>
  );
}
