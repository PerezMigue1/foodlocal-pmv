# FoodLocal v1.0

Pedidos para recoger en pequeños negocios de comida de Huejutla de Reyes, Hidalgo.
Proyecto Integradora · UTHH · Bina 01, Grupo B.

- **Rama de esta versión:** `produccion-supabase` (la rama `main` conserva el PMV estático v0.1).
- **Stack:** Next.js 16 (App Router) + Supabase (Auth, PostgreSQL con RLS y funciones) + Vercel.
- **Base de datos:** proyecto de Supabase `foodlocal-pmv` (`iampsfbllpizgslwxgsu`).

## Roles
| Rol | Cómo se obtiene | Qué hace |
|---|---|---|
| Cliente | Se registra en **Entrar > Crear cuenta > Pedir comida** | Ve negocios y menús, hace pedidos (se guardan en la base), ve el estado en **Mis pedidos** y puede cancelar mientras el negocio no lo prepara. |
| Negocio | Se registra en **Crear cuenta > Vender comida** | En **Mi negocio**: menú (agregar, editar, agotar, quitar), confirmar el menú del día, "hoy no abro", datos y horario, y atiende pedidos: preparando, listo para recoger, entregado o cancelado. Queda **en revisión** hasta que el admin lo aprueba. |
| Admin | Solo se asigna desde la base (ver abajo) | En **Administración**: aprueba, da de baja o reactiva negocios; en **Administrar** de cada negocio edita su menú, su horario y sus datos, confirma su menú o marca "hoy no abre" (por si el negocio no lo hace) y ve sus pedidos en solo lectura. Ve indicadores, pedidos y usuarios. **No hace pedidos.** |

Nadie puede darse el rol de admin al registrarse ni cambiar su propio rol: el perfil se crea con un trigger y el rol no tiene permiso de edición.

## Negocio de demostración
"Cocina de Lupita (demostración)" reproduce la oferta de la v0.1 (Mole rojo $55, Enchiladas verdes $45, Pozole $60, Agua de horchata $15 y Tamales oaxaqueños $35 agotado; 11:00 a 18:00). Muestra la franja «Datos de demostración», se prueba **sin cuenta** y **no guarda pedidos**: solo arma el mensaje y abre WhatsApp. No cuenta en los indicadores del admin.

**Ruta de demostración para el docente:** abrir el sitio, entrar a Cocina de Lupita, agregar 2 Mole rojo y 1 Agua de horchata (total $125), dejar la hora en 14:00, escribir «sin cebolla.», tocar **Enviar pedido por WhatsApp** y revisar la vista previa; **Abrir WhatsApp** abre el chat con el texto.

## Recorrido central
1. **Entrada:** el cliente abre el sitio, elige un negocio aprobado y agrega platillos al carrito (sin cuenta).
2. **Acción:** elige la hora de recogida y toca **Entrar para hacer el pedido** o **Hacer pedido**; si no tenía sesión, el carrito se conserva al entrar.
3. **Resultado comprobable:** la base calcula el total con los precios reales, genera un folio (`FL-XXXXXX`) y el pedido aparece al momento en **Mis pedidos** del cliente y en **Mi negocio** del negocio; cada cambio de estado se ve en ambos lados.

## Seguridad (en la base, no solo en la página)
- RLS en todas las tablas. Cada cliente ve solo sus pedidos; cada negocio solo los suyos y el nombre de quien pidió.
- Los pedidos se crean únicamente con la función `crear_pedido`, que toma precios de la base, rechaza agotados, cantidades fuera de 1 a 10, horas fuera de horario o ya pasadas, negocios no aprobados o cerrados hoy, y pedidos a tu propio negocio.
- Los estados cambian solo con `cambiar_estado_pedido` (negocio: avanza o cancela; cliente: cancela si está "recibido"; admin: todo).
- Solo el admin aprueba, da de baja o reactiva negocios (`admin_estado_negocio`). El negocio no puede cambiar su propio estado.
- El admin puede editar el menú y los datos de cualquier negocio; un negocio solo los suyos. El admin no puede crear pedidos (lo rechaza `crear_pedido`).
- Los cambios hechos por el admin quedan marcados (`por_admin`) y no cuentan en la métrica H1.
- Cada cambio del menú y cada confirmación quedan en `actualizaciones_oferta` (métrica H1 del experimento: días-negocio con menú actualizado).
- En el código solo está la llave **publicable** de Supabase, que es pública por diseño. No hay llaves secretas.

## Configuración (una sola vez)
1. **Vercel:** `vercel.json` ya indica el framework Next.js. Las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` son opcionales (si no están, se usan las de `lib/config.ts`).
2. **Supabase > Authentication > URL Configuration:** Site URL `https://foodlocal-pmv.vercel.app` y en Redirect URLs `https://foodlocal-pmv.vercel.app/**` y `https://*.vercel.app/**`.
3. **Confirmación de correo:** el correo gratuito de Supabase envía muy pocos correos por hora. Para el lanzamiento se recomienda desactivar *Confirm email* (Authentication > Sign In / Providers > Email) o configurar un SMTP propio. El sitio funciona con ambas opciones.
4. **Primer admin:** regístrate como cliente y luego, en Supabase > SQL Editor:
   ```sql
   update public.perfiles set rol = 'admin'
   where id = (select id from auth.users where email = 'TU_CORREO');
   ```

## Ejecutar en Windows
```powershell
PS C:\Users\idashido\foodlocal-pmv> git switch produccion-supabase
PS C:\Users\idashido\foodlocal-pmv> npm install
PS C:\Users\idashido\foodlocal-pmv> npm test
PS C:\Users\idashido\foodlocal-pmv> npm run dev
```
Abre http://localhost:3000. `npm run build` compila la versión de producción.

## Estructura
| Ruta | Archivo |
|---|---|
| `/` directorio | `app/page.tsx` |
| `/negocio/[id]` menú y carrito | `app/negocio/[id]/page.tsx`, `components/MenuYCarrito.tsx` |
| `/ingresar` entrar y registro | `app/ingresar/page.tsx`, `components/FormAcceso.tsx`, `app/auth/callback/route.ts` |
| `/mis-pedidos` | `app/mis-pedidos/page.tsx` |
| `/panel` negocio | `app/panel/page.tsx`, `components/panel/*` |
| `/admin` | `app/admin/page.tsx`, `components/admin/*` |
| `/admin/negocios/[id]` administrar un negocio | `app/admin/negocios/[id]/page.tsx` |
| Sesión | `proxy.ts`, `lib/supabase/*`, `lib/sesion.ts` |
| Reglas puras y pruebas | `lib/formato.ts`, `scripts/pruebas.test.ts` |
| Colores | `app/colores.css` (solo colores) |

## Pruebas
- `npm test`: 8 pruebas de reglas puras (pesos, totales, horas, estados, WhatsApp, errores).
- Base de datos: se verificaron con usuarios simulados el alta por rol (un intento de registrarse como admin quedó como cliente), los bloqueos de autoaprobación, cambio de rol, inserciones anónimas, pedidos con agotados, cantidad 11, carrito vacío, pedido propio, pedido anónimo, acceso a pedidos ajenos y la secuencia de estados. El total de 2 Mole rojo + 1 Agua de horchata dio $125 calculado en el servidor.

## Fuera de esta versión
Pagos en línea, entregas a domicilio, notificaciones y subida de fotos. WhatsApp es solo un enlace opcional para avisar al negocio.
