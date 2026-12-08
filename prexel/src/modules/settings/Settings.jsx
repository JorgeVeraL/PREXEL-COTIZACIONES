import { useRef, useState } from 'react';
import { ImagePlus, Replace, Save, Trash2 } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { useConfirm, useToast } from '../../components/Feedback.jsx';
import { Button, Field, PageHeader } from '../../components/ui.jsx';
import { isEmail } from '../../utils/format.js';

const TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('No se pudo leer el archivo.')); r.readAsDataURL(file); });

function LogoSection() {
  const { logo, setLogo, removeLogo } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const input = useRef(null);
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast('Usa un archivo PNG, JPG o SVG.', 'error');
    if (file.size > 5 * 1024 * 1024) return toast('El logotipo pesa más de 5 MB. Usa una versión más ligera.', 'error');
    try {
      const dataUrl = await readFile(file);
      await new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = () => rej(new Error('El archivo no es una imagen válida.')); i.src = dataUrl; });
      await setLogo({ dataUrl, name: file.name, type: file.type, size: file.size, updatedAt: new Date().toISOString() });
      toast('Logotipo guardado. Se usará en todas las cotizaciones.');
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async () => {
    if (await confirm({ title: 'Eliminar logotipo', message: 'Las cotizaciones se mostrarán solo con el nombre comercial hasta que cargues otro logotipo.', confirmText: 'Eliminar', danger: true })) { await removeLogo(); toast('Logotipo eliminado.'); }
  };
  return (
    <section className="form-section">
      <h2>Logotipo</h2>
      <div className="logo-box">
        <div className="logo-preview">{logo ? <img src={logo.dataUrl} alt="Logotipo actual" /> : <span>Sin logotipo cargado</span>}</div>
        <div className="logo-actions">
          <p className="hint">PNG, JPG o SVG, hasta 5 MB. Se conservan sus proporciones y su transparencia.</p>
          <input ref={input} type="file" accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml" hidden onChange={onFile} />
          <div className="row">
            <Button variant={logo ? 'secondary' : 'primary'} icon={logo ? Replace : ImagePlus} onClick={() => input.current.click()}>{logo ? 'Reemplazar logotipo' : 'Cargar logotipo'}</Button>
            {logo && <Button icon={Trash2} className="danger-text" onClick={remove}>Eliminar</Button>}
          </div>
          {logo && <p className="hint">{logo.name}</p>}
        </div>
      </div>
    </section>
  );
}

export default function Settings() {
  const { settings, saveSettings } = useStore();
  const toast = useToast();
  const [f, setF] = useState({ ...settings, defaultValidity: String(settings.defaultValidity) });
  const [err, setErr] = useState({});
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = (e) => {
    e.preventDefault();
    const x = {};
    if (!f.companyName.trim()) x.companyName = 'El nombre comercial es obligatorio.';
    if (f.email.trim() && !isEmail(f.email.trim())) x.email = 'El correo no parece válido.';
    const v = Number(f.defaultValidity);
    if (!Number.isInteger(v) || v < 1 || v > 365) x.defaultValidity = 'Indica de 1 a 365 días.';
    if (!/^#[0-9a-f]{6}$/i.test(f.brandColor)) x.brandColor = 'Usa un color hexadecimal, por ejemplo #0B2545.';
    setErr(x);
    if (Object.keys(x).length) return toast('Revisa los campos marcados.', 'error');
    const t = (s) => (s || '').trim();
    saveSettings({ ...f, companyName: t(f.companyName), owner: t(f.owner), role: t(f.role), phone: t(f.phone), email: t(f.email), address: t(f.address),
      rfc: t(f.rfc).toUpperCase(), fiscal: t(f.fiscal), thanks: t(f.thanks), defaultConditions: f.defaultConditions.trim(), defaultScope: f.defaultScope.trim(),
      defaultPayment: f.defaultPayment.trim(), defaultWarranty: f.defaultWarranty.trim(), defaultValidity: v });
    toast('Configuración guardada.');
  };

  return (
    <div className="page">
      <PageHeader title="Configuración empresarial" subtitle="Estos datos se usan automáticamente en todas tus cotizaciones." />
      <LogoSection />
      <form onSubmit={save} noValidate>
        <section className="form-section">
          <h2>Datos de la empresa</h2>
          <div className="grid2">
            <Field label="Nombre comercial" error={err.companyName}><input className="input" value={f.companyName} onChange={on('companyName')} /></Field>
            <Field label="Responsable"><input className="input" value={f.owner} onChange={on('owner')} /></Field>
            <Field label="Cargo" className="span-2"><input className="input" value={f.role} onChange={on('role')} /></Field>
            <Field label="Teléfono" optional><input className="input" inputMode="tel" value={f.phone} onChange={on('phone')} /></Field>
            <Field label="Correo electrónico" optional error={err.email}><input className="input" type="email" value={f.email} onChange={on('email')} /></Field>
            <Field label="Dirección" optional className="span-2"><input className="input" value={f.address} onChange={on('address')} /></Field>
            <Field label="RFC" optional><input className="input" value={f.rfc} onChange={on('rfc')} /></Field>
            <Field label="Datos fiscales" optional><input className="input" value={f.fiscal} onChange={on('fiscal')} placeholder="Razón social, régimen, etc." /></Field>
          </div>
        </section>
        <section className="form-section">
          <h2>Apariencia del documento</h2>
          <div className="grid2">
            <Field label="Color corporativo" error={err.brandColor} hint="Se aplica a títulos y al bloque del importe.">
              <div className="color-row"><input type="color" value={/^#[0-9a-f]{6}$/i.test(f.brandColor) ? f.brandColor : '#0B2545'} onChange={on('brandColor')} aria-label="Selector de color" /><input className="input" value={f.brandColor} onChange={on('brandColor')} /></div>
            </Field>
            <Field label="Vigencia predeterminada (días)" error={err.defaultValidity}><input className="input" inputMode="numeric" value={f.defaultValidity} onChange={on('defaultValidity')} /></Field>
            <Field label="Mensaje de agradecimiento" className="span-2"><textarea className="input" rows={3} value={f.thanks} onChange={on('thanks')} /></Field>
          </div>
        </section>
        <section className="form-section">
          <h2>Condiciones comerciales predeterminadas <span className="opt">(opcional)</span></h2>
          <p className="section-note">Se cargan en cada cotización nueva y puedes cambiarlas caso por caso. Déjalas vacías si no quieres incluirlas.</p>
          <div className="grid2">
            <Field label="Alcance del trabajo" className="span-2"><textarea className="input" rows={3} value={f.defaultScope} onChange={on('defaultScope')} /></Field>
            <Field label="Condiciones del servicio" className="span-2"><textarea className="input" rows={3} value={f.defaultConditions} onChange={on('defaultConditions')} /></Field>
            <Field label="Forma de pago"><textarea className="input" rows={2} value={f.defaultPayment} onChange={on('defaultPayment')} /></Field>
            <Field label="Garantía"><textarea className="input" rows={2} value={f.defaultWarranty} onChange={on('defaultWarranty')} /></Field>
          </div>
        </section>
        <div className="form-bar"><p>Los cambios no afectan el contenido de cotizaciones ya guardadas, solo su encabezado y pie al volver a exportarlas.</p><Button variant="primary" icon={Save} type="submit">Guardar cambios</Button></div>
      </form>
    </div>
  );
}
