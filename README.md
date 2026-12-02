# FoodLocal v1.0

Menú del día de pequeños negocios de comida de Huejutla de Reyes, Hidalgo, con pedido por WhatsApp para recoger en el local.
Proyecto Integradora · UTHH · Bina 01, Grupo B.

- **Rama:** `main` (también se publica en `produccion-supabase`). Vercel despliega `main` en https://foodlocal-pmv.vercel.app
- **Stack:** Next.js 16 (App Router) + Supabase (Auth, PostgreSQL con RLS y funciones) + Vercel.
- **Base de datos:** proyecto de Supabase `foodlocal-pmv` (`iampsfbllpizgslwxgsu`).

## Compromiso de privacidad (meses 1 y 2)
El cliente **no crea cuenta** y **no deja datos**. Arma su pedido en el navegador, revisa la vista previa del mensaje y lo envía por WhatsApp con un enlace `wa.me`. El pedido viaja en el mensaje: **FoodLocal no lo guarda** y la base no tiene tablas de pedidos ni de clientes.

## Roles
| Rol | Cómo se obtiene | Qué hace |
|---|---|---|
| Cliente | No tiene cuenta | Ve los negocios aprobados y su menú del día, arma el pedido, elige hora de recogida y nota, y lo envía por WhatsApp. Paga en el local. |
| Negocio | Se registra en **Entrar > Registrar negocio** | En **Mi negocio**: oferta del día (agregar, editar, agotar, quitar platillos), datos, horario y WhatsApp, confirmar la oferta de hoy y "hoy no abro". Queda **en revisión** hasta que el admin lo aprueba. Los pedidos le llegan a su WhatsApp. |
| Admin | Solo se asigna desde la base (ver abajo) | En **Administración**: aprueba, da de baja o reactiva negocios; en **Administrar** edita la oferta, el horario y los datos de un negocio, confirma su oferta o marca "hoy no abre". Ve los indicadores de negocios y la métrica H1. **No hace pedidos.** |

Nadie puede darse el rol de admin al registrarse ni cambiar su propio rol: el perfil se crea con un trigger (siempre como negocio) y el rol no tiene permiso de edición.

## Negocio de demostración
"Cocina de Lupita (demostración)" reproduce la oferta de la v0.1 (Mole rojo $55, Enchiladas verdes $45, Pozole $60, Agua de horchata $15 y Tamales oaxaqueños $35 agotado; 11:00 a 18:00). Muestra la franja «Datos de demostración» y no cuenta en los indicadores del admin.

**Ruta de demostración para el docente:** abrir el sitio, entrar a Cocina de Lupita, agregar 2 Mole rojo y 1 Agua de horchata (total $125), dejar la hora en 14:00, escribir «sin cebolla.», tocar **Enviar pedido por WhatsApp** y revisar la vista previa; **Abrir WhatsApp** abre el chat con el texto.

## Recorrido central
1. **Entrada:** el cliente abre el sitio, elige un negocio aprobado y agrega platillos (sin cuenta).
2. **Acción:** elige la hora de recogida, escribe una nota opcional y toca **Enviar pedido por WhatsApp**.
3. **Resultado comprobable:** aparece la vista previa con el mensaje armado (platillos, total, hora y nota); **Abrir WhatsApp** abre el chat del negocio con ese texto y **Copiar mensaje** lo copia. Nada se guarda en la base.

## Seguridad (en la base, no solo en la página)
- RLS en todas las tablas. Cualquiera puede leer los negocios aprobados y sus platillos; solo el dueño o el admin pueden editarlos.
- Solo el admin aprueba, da de baja o reactiva negocios (`admin_estado_negocio`). El negocio no puede cambiar su propio estado.
- `confirmar_oferta` registra que el negocio revisó su oferta del día aunque no cambie nada.
- Cada cambio de la oferta y cada confirmación quedan en `actualizaciones_oferta` (métrica H1: días-negocio con menú actualizado). Los cambios del admin quedan marcados (`por_admin`) y no cuentan.
- En el código solo está la llave **publicable** de Supabase, que es pública por diseño. No hay llaves secretas.

## Configuración (una sola vez)
1. **Vercel:** `vercel.json` ya indica el framework Next.js. Las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` son opcionales (si no están, se usan las de `lib/config.ts`).
2. **Supabase > Authentication > URL Configuration:** Site URL `https://foodlocal-pmv.vercel.app` y en Redirect URLs `https://foodlocal-pmv.vercel.app/**` y `https://*.vercel.app/**`.
3. **Confirmación de correo:** el correo gratuito de Supabase envía muy pocos correos por hora. Se recomienda desactivar *Confirm email* (Authentication > Sign In / Providers > Email) o configurar un SMTP propio. El sitio funciona con ambas opciones.
4. **Primer admin:** regístrate como negocio y luego, en Supabase > SQL Editor:
   ```sql
   update public.perfiles set rol = 'admin'
   where id = (select id from auth.users where email = 'TU_CORREO');
   delete from public.negocios
   where propietario_id = (select id from auth.users where email = 'TU_CORREO');
   ```

## Ejecutar en Windows
```powershell
PS C:\Users\idashido\foodlocal-pmv> git switch main
PS C:\Users\idashido\foodlocal-pmv> npm install
PS C:\Users\idashido\foodlocal-pmv> npm test
PS C:\Users\idashido\foodlocal-pmv> npm run dev
```
Abre http://localhost:3000. `npm run build` compila la versión de producción.

## Estructura
| Ruta | Archivo |
|---|---|
| `/` directorio | `app/page.tsx` |
| `/negocio/[id]` menú, pedido y vista previa | `app/negocio/[id]/page.tsx`, `components/MenuYCarrito.tsx` |
| `/ingresar` entrar y registro de negocios | `app/ingresar/page.tsx`, `components/FormAcceso.tsx`, `app/auth/callback/route.ts` |
| `/panel` negocio | `app/panel/page.tsx`, `components/panel/*` |
| `/admin` | `app/admin/page.tsx`, `components/admin/*` |
| `/admin/negocios/[id]` administrar un negocio | `app/admin/negocios/[id]/page.tsx` |
| `/privacidad` aviso de privacidad | `app/privacidad/page.tsx` |
| Sesión | `proxy.ts`, `lib/supabase/*`, `lib/sesion.ts` |
| Reglas puras y pruebas | `lib/formato.ts`, `scripts/pruebas.test.ts` |
| Colores | `app/colores.css` (solo colores) |

## Pruebas
- `npm test`: pruebas de reglas puras (pesos, totales, horas, oferta de hoy, mensaje y enlace de WhatsApp, errores).
- Base de datos: se verificaron con usuarios simulados el alta (un intento de registrarse como admin quedó como negocio), los bloqueos de autoaprobación y de cambio de rol, las inserciones anónimas y la edición de negocios ajenos.

## Fuera de esta versión
Pagos en línea, entregas a domicilio, notificaciones, subida de fotos y la API de WhatsApp Business. El envío es un enlace `wa.me` con el mensaje armado.
