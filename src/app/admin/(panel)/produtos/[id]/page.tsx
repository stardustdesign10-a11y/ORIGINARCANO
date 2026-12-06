import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { centsToInput, formatBRL } from "@/lib/format";
import ImageUploader from "../ImageUploader";
import { saveProduct, duplicateProduct, addVariant, updateVariant, deleteVariant, moveImage, updateImageAlt, deleteImage } from "../actions";

const ERROS = {
  dados: "Confira os campos do produto.", preco: "Informe um preço válido (ex.: 199,90).", promo: "O preço promocional precisa ser menor que o preço normal.",
  publicar: "Para publicar, salve o produto e cadastre ao menos uma variante ativa e uma foto.", duplicado: "Já existe um produto com esse código ou endereço.",
  variante: "Confira tamanho, cor e quantidade.", "variante-duplicada": "Essa combinação de tamanho e cor já existe.",
  "variante-desativada": "A variante tem histórico de estoque ou pedidos e não pode ser apagada. Ela foi desativada.",
};

export default async function Produto({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["operations"]);
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "novo";
  const a = adminClient();
  let p: any = {};
  let variants: any[] = [];
  let images: any[] = [];
  if (!isNew) {
    const r = await a.from("products").select("*").eq("id", id).maybeSingle();
    if (!r.data) notFound();
    p = r.data;
    const [v, i] = await Promise.all([
      a.from("product_variants").select("*").eq("product_id", id).order("size").order("color"),
      a.from("product_images").select("*").eq("product_id", id).order("position").order("id"),
    ]);
    variants = v.data ?? [];
    images = i.data ?? [];
  }
  const [{ data: cats }, { data: cols }] = await Promise.all([
    a.from("categories").select("id,name").order("position"),
    a.from("collections").select("id,name").order("name"),
  ]);
  return (
    <>
      <p className="mono"><Link href="/admin/produtos">← Produtos</Link></p>
      <h1>{isNew ? "Novo produto" : p.name}</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} />

      <form action={saveProduct} style={{ maxWidth: 640 }}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <div className="row">
          <label><span className="mono">Código interno</span><input name="code" defaultValue={p.code ?? ""} required maxLength={40} /></label>
          <label style={{ flex: "2 1 260px" }}><span className="mono">Nome</span><input name="name" defaultValue={p.name ?? ""} required maxLength={120} /></label>
        </div>
        <label><span className="mono">Endereço na loja (opcional)</span><input name="slug" defaultValue={p.slug ?? ""} maxLength={80} /><small>Gerado a partir do nome se ficar vazio.</small></label>
        <label><span className="mono">Descrição</span><input name="description" defaultValue={p.description ?? ""} maxLength={4000} /></label>
        <div className="row">
          <label><span className="mono">Categoria</span>
            <select name="category_id" defaultValue={p.category_id ?? ""}><option value="">Sem categoria</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label><span className="mono">Coleção</span>
            <select name="collection_id" defaultValue={p.collection_id ?? ""}><option value="">Sem coleção</option>{(cols ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
        </div>
        <div className="row">
          <label><span className="mono">Preço (R$)</span><input name="price" defaultValue={centsToInput(p.price_cents)} required inputMode="decimal" placeholder="0,00" /></label>
          <label><span className="mono">Preço promocional (R$)</span><input name="promo_price" defaultValue={centsToInput(p.promo_price_cents)} inputMode="decimal" placeholder="opcional" /></label>
        </div>
        <label><span className="mono">Composição</span><input name="composition" defaultValue={p.composition ?? ""} maxLength={500} /></label>
        <label><span className="mono">Guia de medidas</span><input name="size_guide" defaultValue={p.size_guide?.text ?? ""} maxLength={2000} /><small>Texto livre. Ex.: P: busto 52 cm, comprimento 70 cm.</small></label>
        <div className="row">
          <label><span className="mono">Status</span>
            <select name="status" defaultValue={p.status ?? "draft"}><option value="draft">Rascunho</option><option value="published">Publicado</option><option value="archived">Arquivado</option></select>
          </label>
          <label style={{ flex: "0 0 140px" }}><span className="mono">Ativo</span><input name="active" type="checkbox" defaultChecked={p.active ?? true} style={{ width: "auto" }} /></label>
        </div>
        <button className="btn" type="submit">Salvar produto</button>
      </form>

      {!isNew && (
        <>
          <form action={duplicateProduct} style={{ marginTop: 14 }}>
            <input type="hidden" name="id" value={id} />
            <button className="btn o" type="submit">Duplicar produto</button> <small>Cria um rascunho com as mesmas variantes (estoque zerado) e fotos.</small>
          </form>

          <h2 style={{ marginTop: 40 }}>Variantes (tamanho e cor)</h2>
          <table>
            <thead><tr><th>Código (SKU)</th><th>Tamanho</th><th>Cor</th><th>Em estoque</th><th>Reservado</th><th>Disponível</th><th>Alerta</th><th>Ativa</th><th></th></tr></thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.id}>
                  <td>{v.sku}</td><td>{v.size}</td><td>{v.color}</td><td>{v.stock_on_hand}</td><td>{v.stock_reserved}</td><td>{v.stock_on_hand - v.stock_reserved}</td>
                  <td colSpan={2}>
                    <form action={updateVariant} className="row" style={{ margin: 0, flexWrap: "nowrap" }}>
                      <input type="hidden" name="variant_id" value={v.id} /><input type="hidden" name="product_id" value={id} />
                      <input name="alert" type="number" min={0} defaultValue={v.low_stock_alert} style={{ width: 70 }} aria-label="Alerta de estoque baixo" />
                      <input name="active" type="checkbox" defaultChecked={v.active} style={{ width: "auto" }} aria-label="Ativa" />
                      <button className="btn o" type="submit">Salvar</button>
                    </form>
                  </td>
                  <td>
                    <form action={deleteVariant}><input type="hidden" name="variant_id" value={v.id} /><input type="hidden" name="product_id" value={id} /><button className="btn o" type="submit">Excluir</button></form>
                  </td>
                </tr>
              ))}
              {variants.length === 0 && <tr><td colSpan={9}>Nenhuma variante ainda.</td></tr>}
            </tbody>
          </table>
          <form action={addVariant} className="row" style={{ marginTop: 16 }}>
            <input type="hidden" name="product_id" value={id} />
            <label style={{ flex: "0 0 110px" }}><span className="mono">Tamanho</span><input name="size" required maxLength={12} placeholder="M" /></label>
            <label style={{ flex: "0 0 160px" }}><span className="mono">Cor</span><input name="color" required maxLength={30} placeholder="Preto" /></label>
            <label style={{ flex: "0 0 140px" }}><span className="mono">Estoque inicial</span><input name="stock" type="number" min={0} defaultValue={0} /></label>
            <label style={{ flex: "0 0 140px" }}><span className="mono">Alerta abaixo de</span><input name="alert" type="number" min={0} defaultValue={3} /></label>
            <button className="btn" type="submit">Adicionar variante</button>
          </form>

          <h2 style={{ marginTop: 40 }}>Fotos</h2>
          <p><small>Envie JPG, PNG ou WebP de até 5 MB. A primeira foto é a principal. Preço atual: {formatBRL(p.price_cents)}.</small></p>
          <ImageUploader productId={id} />
          <div className="cards">
            {images.map((im, idx) => (
              <div className="card" key={im.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt={im.alt ?? ""} style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover" }} />
                <span className="mono">{idx === 0 ? "Principal" : `Foto ${idx + 1}`}</span>
                <form action={updateImageAlt} style={{ margin: "8px 0" }}>
                  <input type="hidden" name="image_id" value={im.id} /><input type="hidden" name="product_id" value={id} />
                  <input name="alt" defaultValue={im.alt ?? ""} placeholder="Descrição da foto" maxLength={160} aria-label="Descrição da foto" />
                  <button className="btn o" type="submit" style={{ marginTop: 6 }}>Salvar descrição</button>
                </form>
                <div className="row" style={{ margin: 0 }}>
                  {(["up", "down"] as const).map((dir) => (
                    <form action={moveImage} key={dir}>
                      <input type="hidden" name="image_id" value={im.id} /><input type="hidden" name="product_id" value={id} /><input type="hidden" name="dir" value={dir} />
                      <button className="btn o" type="submit" disabled={(dir === "up" && idx === 0) || (dir === "down" && idx === images.length - 1)}>{dir === "up" ? "←" : "→"}</button>
                    </form>
                  ))}
                  <form action={deleteImage}><input type="hidden" name="image_id" value={im.id} /><input type="hidden" name="product_id" value={id} /><button className="btn o" type="submit">Excluir</button></form>
                </div>
              </div>
            ))}
            {images.length === 0 && <p>Nenhuma foto ainda.</p>}
          </div>
        </>
      )}
    </>
  );
}
