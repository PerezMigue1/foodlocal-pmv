# FoodLocal · PMV v0.2 (menú del día de varios negocios con pedido por WhatsApp)

Proyecto Integradora · UTHH · Bina 01, Grupo B · Versión v0.2 · 1 de diciembre de 2026

**PMV publicado (versión evaluada):** https://foodlocal-pmv.vercel.app/

**Repositorio:** https://github.com/PerezMigue1/foodlocal-pmv (Vercel publica cada cambio de la rama `main`)

## Qué es
Un sitio web estático para pequeños negocios de comida de Huejutla. Es el producto mínimo del experimento *concierge* del mes 2:
cada negocio manda su oferta del día por WhatsApp, **el equipo la publica a mano** con la página `publicar.html`, y el cliente
arma su pedido y lo envía por WhatsApp al negocio con un folio. FoodLocal no guarda pedidos, no hay cuentas, no hay pagos ni entregas organizadas.

Hipótesis que pone a prueba (mes 2): H1, los negocios envían su oferta antes de las 12:00 sin que se la pidan; H2, el equipo dedica
10 minutos o menos por día-negocio. El sitio publica la oferta, cronometra la publicación y genera la fila de la bitácora;
**la conducta de los negocios se registra en la bitácora**, no la mide el sitio por sí solo.

## Páginas
| Página | Para quién | Qué hace |
|---|---|---|
| `/` | Cliente | Directorio de negocios con su estado: demostración, actualizada hoy, sin confirmar u hoy no abre |
| `/?n=N01` | Cliente | Menú del día de un negocio, carrito, validaciones, vista previa y envío por WhatsApp con folio. Es la liga (o QR) que se comparte de cada negocio |
| `/publicar.html` | Equipo | Lee el mensaje del negocio, deja revisar la oferta, genera `menu.js`, cronometra los minutos y genera la fila de la bitácora |
| `/privacidad.html` | Todos | Aviso de privacidad simplificado |

## Recorrido central (entrada, acción y resultado)
1. **Entrada:** la persona abre el enlace, elige un negocio y ve su menú del día (platillos, precios y si están disponibles o agotados).
2. **Acción:** agrega platillos, elige la hora de recogida y, si quiere, escribe una nota para la cocina.
3. **Resultado comprobable:** la página muestra la vista previa del mensaje con el total correcto y un folio (`FL-N01-XXXX`), y abre WhatsApp con el pedido ya redactado.

### Ruta de demostración para el docente (3 minutos)
1. Abrir https://foodlocal-pmv.vercel.app/ desde cualquier navegador, sin cuenta. Se ven tres negocios de demostración.
2. Tocar **Ver menú** en *Cocina de Lupita (demostración)*.
3. Tocar **Agregar** dos veces en *Mole rojo* y una vez en *Agua de horchata*. El total debe ser **$125**.
4. Dejar la hora de recogida en **14:00** y escribir en la nota: `sin cebolla.`
5. Tocar **Enviar pedido por WhatsApp**. La vista previa debe decir (el folio cambia en cada pedido):

```
¡Hola! Pedido desde FoodLocal:
• 2x Mole rojo ($110)
• 1x Agua de horchata ($15)
Total: $125
Recoger a las 14:00
Nota: sin cebolla.
Folio: FL-N01-XXXX
¡Gracias!
```
6. Tocar **Abrir WhatsApp**. En la demostración no hay un número publicado, así que WhatsApp deja elegir el contacto.
7. (Trabajo del equipo) Abrir **Equipo: publicar oferta** al pie de la página, elegir N02, pegar `Bocoles de frijol 13` y `Café de olla agotado`,
   tocar **Leer mensaje y llenar platillos** y luego **Generar menu.js**. Aparecen el archivo listo para pegar, los minutos y la fila de la bitácora.

### Errores básicos que se atienden
- Carrito vacío: avisa «Agrega al menos un platillo.» y no abre el mensaje.
- Hora fuera del horario del negocio o sin hora: avisa y no continúa.
- Platillo agotado: el botón está desactivado; no se puede pedir.
- Nota de más de 140 caracteres: avisa. Máximo 10 unidades por platillo.
- Negocio que avisó que hoy no abre: se ve el menú, pero no se puede enviar el pedido.
- Enlace a un negocio que no existe (`?n=N99`): «No encontramos ese negocio» con regreso a la lista.
- Si no carga `menu.js`: «No se pudo cargar la oferta del día».
- En `publicar.html`: precio en 0 o vacío, platillo sin nombre o repetido, horario invertido, WhatsApp con dígitos de más o de menos y fecha u hora inválida no dejan generar el archivo.

## Qué hace el software y qué hace el equipo
| Software | Trabajo manual del equipo |
|---|---|
| Mostrar el directorio y la oferta de cada negocio desde `menu.js` | Recibir la oferta del negocio por WhatsApp |
| Calcular el total, validar el pedido y generar el folio | Pegar el mensaje en `publicar.html` y revisar precios y disponibilidad |
| Armar el mensaje y abrir WhatsApp | Copiar el `menu.js` generado y guardarlo en GitHub (*Commit changes*) |
| Mostrar «sin confirmar» si la oferta no es de hoy | Revisión de una segunda persona y aviso al negocio «Ya está publicado» |
| Cronometrar la publicación y armar la fila de la bitácora | Pegar la fila en la bitácora y completar pedidos por el enlace, incidentes y observaciones al cierre |

## Cómo publicar la oferta del día (operación manual)
1. Abrir https://foodlocal-pmv.vercel.app/publicar.html y elegir el negocio (el cronómetro arranca).
2. Anotar la hora en que llegó el mensaje y el día del experimento; marcar si el equipo tuvo que pedir la oferta o si el negocio no abre hoy.
3. Pegar el mensaje del negocio (una línea por platillo, por ejemplo `Pozole 60` o `Tamales 35 agotado`, o bien `igual que ayer`) y tocar **Leer mensaje**.
4. Revisar los platillos y tocar **Generar menu.js**.
5. Tocar **Copiar menu.js**, abrir el enlace *menu.js en GitHub*, reemplazar todo el texto y guardar con *Commit changes*. Vercel publica en uno o dos minutos.
6. Una segunda persona revisa la página del negocio y se le avisa al negocio. Copiar la fila de la bitácora.

Para un negocio real: en *Datos del negocio* quitar la marca de demostración, escribir sus datos y, solo con su autorización escrita, su WhatsApp.
Los códigos N01, N02 y N03 se conservan para que las ligas y los QR no cambien.

## Roles de acceso
| Rol | Qué puede hacer en la v0.2 |
|---|---|
| Cliente | Acceso público, sin cuenta: ve los negocios, arma el pedido y lo envía por WhatsApp. |
| Negocio (dueño o encargado) | No entra al sitio: manda su oferta por WhatsApp y el equipo la publica. Puede pedir su baja y la exportación de su menú. |
| Administrador (equipo FoodLocal) | Usa `publicar.html` y tiene permiso de escritura en el repositorio: da de alta negocios con su consentimiento, publica la oferta y retira ofertas. |

`publicar.html` es pública pero no cambia nada por sí sola: solo genera texto. Publicar requiere permiso de escritura en el repositorio.
No hay contraseñas, claves, tokens ni variables de entorno en el código.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index.html`, `app.js` | Sitio del cliente: directorio y menú por negocio |
| `publicar.html`, `publicar.js` | Página del equipo para publicar la oferta |
| `privacidad.html` | Aviso de privacidad |
| `menu.js` | **Oferta del día de todos los negocios** (lo único que se cambia cada día) |
| `logic.js` | Reglas sin DOM: total, validaciones, folio, mensaje, lectura del mensaje del negocio, `menu.js` y bitácora |
| `styles.css`, `favicon.svg` | Estilos (móvil primero) e ícono |
| `pruebas.js` | 28 pruebas automáticas de `logic.js` y de `menu.js` (`node pruebas.js`) |

## Cómo probarlo en la computadora (Windows)
```powershell
PS C:\Users\idashido\foodlocal-pmv> node pruebas.js
PS C:\Users\idashido\foodlocal-pmv> npx serve .
```
También funciona abriendo `index.html` con doble clic. No hay dependencias que instalar.

## Publicación
El proyecto está importado en Vercel desde este repositorio (Add New > Project, sin framework ni comando de build).
Cada `git push` a `main` vuelve a publicar. En el plan gratuito, el commit debe ser del dueño de la cuenta de Vercel.

## Privacidad y límites
- La página no usa cookies, análisis ni formularios que envíen datos. El carrito vive solo en la memoria de la página.
- No se pide nombre, teléfono ni dirección. Al abrir WhatsApp, el cliente comparte su número con el negocio, como en cualquier mensaje.
- El folio no identifica a nadie; solo permite al negocio contar los pedidos que llegaron por el enlace.
- En la demostración **no se publica ningún número de teléfono** y los negocios, platillos y precios están marcados como demostración.
- Límites de v0.2: solo recoger en el local, sin pagos, sin cuentas, sin panel de autoservicio del negocio, sin versión instalable (PWA).
  Quedan fuera a propósito: el ciclo de aprendizaje prueba primero si los negocios mantienen su oferta (H1).

## Versiones
| Versión | Fecha | Cambios |
|---|---|---|
| v0.1 | 2026-12-01 | Primera versión publicable: menú de un negocio, carrito, validaciones, vista previa y envío por WhatsApp. |
| v0.2 | 2026-12-01 | Directorio con tres negocios (N01 a N03) y liga por negocio; folio en el pedido; estado «hoy no abre»; página del equipo `publicar.html` con lectura del mensaje, cronómetro y fila de bitácora; aviso de privacidad; 12 pruebas nuevas. Publicada en Vercel. |
