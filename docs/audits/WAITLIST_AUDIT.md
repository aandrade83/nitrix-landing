# Waitlist de NitricX: auditoría y recomendación

Fecha: 2026-12-04 · Rama: `feat/seo-optimization` · Estado: **hito independiente, pendiente de decisión**

## 1. Estado encontrado

| Aspecto | Hallazgo |
|---|---|
| Formulario | `components/sections/Waitlist.tsx`, sección `#waitlist` del Home (EN/ES) |
| Envío | **Simulado.** Esperaba 0,9 s y mostraba «You're on the list» / «Ya estás en la lista». El correo no se enviaba a ningún sitio (`// Simulate API call — replace with real endpoint`) |
| Backend | No existe ninguna ruta de API (`app/api/` no existe) ni ningún servicio de correo configurado |
| Puntos de entrada | Botón «Get Early Access» del menú (todas las páginas, `/{lang}#waitlist`), «Join the Waitlist →» en Ingredients y Performance |
| Promesas del texto | «exclusive early-bird pricing, launch-day access», «We'll notify you…», «No spam. Unsubscribe anytime.» |
| Aviso de privacidad | **No existe** una página de privacidad en el sitio |

**Impacto:** todas las personas que se registraron desde la publicación del sitio vieron una confirmación, pero **ningún correo se guardó**. No es posible recuperarlos.

## 2. Corrección aplicada en este hito (sin servicios externos)

El formulario ya **no muestra una confirmación si el correo no se guardó**:

- Solo muestra «Ya estás en la lista» si un endpoint de almacenamiento responde con éxito (`res.ok`).
- El endpoint se configura con la variable `NEXT_PUBLIC_WAITLIST_ENDPOINT`. Hoy no está definida, así que al enviar aparece: «El registro aún no está abierto, así que tu correo no se ha guardado. Vuelve a visitarnos pronto.» (EN: «Sign-ups aren't open yet, so your email was not saved…»).
- Si el endpoint falla, aparece un mensaje de error y el correo se conserva en el campo para reintentar.
- El diseño no cambia: mismo formulario y mismo bloque de confirmación. El mensaje nuevo usa los estilos de texto existentes.
- Prueba: `tests/e2e/navigation.spec.ts`, «waitlist never confirms a sign-up that was not stored» (desktop y mobile).

## 3. Requisitos para el almacenamiento real

1. **Guardar** email, idioma (`en`/`es`), página de origen, fecha y, si existen, parámetros UTM, para segmentar campañas por idioma.
2. **Consentimiento y baja**: el texto promete «Unsubscribe anytime». Hace falta un enlace de baja en cada correo y registrar cuándo y cómo se dio el consentimiento. Se recomienda **doble opt-in**: evita correos falsos y deja prueba del consentimiento.
3. **Aviso de privacidad**: el sitio recoge datos personales y no tiene política de privacidad. Hay que redactarla con asesoría legal (no se redactó aquí) y enlazarla junto al formulario y en el footer.
4. **Protección contra abuso**: validar en el servidor, añadir un campo trampa (honeypot) y limitar envíos por IP.
5. **Claves privadas en el servidor**: la clave del proveedor nunca debe llegar al navegador.

## 4. Opciones

| Opción | Descripción | Ventajas | Inconvenientes |
|---|---|---|---|
| **A. Plataforma de email marketing con API** (p. ej. Brevo, MailerLite, Mailchimp, Klaviyo) + ruta propia `app/api/waitlist/route.ts` | La ruta del servidor valida y envía el contacto a una lista del proveedor, con etiquetas de idioma y origen | Doble opt-in, baja, segmentación y campañas incluidos. Es lo que se usará después para el lanzamiento. Poco código | Requiere crear una cuenta (decisión del negocio) y revisar el tratamiento de datos del proveedor |
| B. Almacenamiento propio en AWS (RDS o DynamoDB) + exportación posterior | La ruta guarda en una base de datos propia | Control total de los datos | Hay que construir la baja, el doble opt-in y la exportación. Es más infraestructura que operar en el servidor actual |
| C. Formulario o hoja de cálculo de terceros (Google Forms/Sheets) | Integración rápida | Inmediata | Sin doble opt-in ni bajas, poco profesional, y migración posterior obligatoria |

**Recomendación: opción A.** El fin declarado del registro es hacer campañas, así que conviene guardar los contactos desde el primer día en la herramienta desde la que se enviarán. Implementación estimada, una vez elegido el proveedor y creada la cuenta:

1. `app/api/waitlist/route.ts`: `POST { email, lang }`, con validación, honeypot y límite por IP. Llama a la API del proveedor con la clave en una variable de entorno **del servidor**. Responde 2xx solo si el proveedor confirma.
2. Definir `NEXT_PUBLIC_WAITLIST_ENDPOINT=/api/waitlist` en el build. El formulario ya está preparado y no necesita más cambios.
3. Plantilla de doble opt-in en EN/ES dentro del proveedor.
4. Página de privacidad y enlace junto al formulario.
5. Pruebas: ruta con proveedor simulado (éxito, error y duplicado) y formulario. La prueba e2e actual se adapta al nuevo estado.

`/api/*` ya queda fuera del middleware de idioma (`proxy.ts`: `matcher` excluye `api`), y el servidor actual (Next.js standalone en Docker, tras nginx) admite rutas de API sin cambios de infraestructura. La clave del proveedor se pasaría como variable de entorno del servicio `nitricx` en `docker-compose.yml`, no en el build.

## 5. Decisiones pendientes del negocio

- Proveedor de email marketing y creación de la cuenta. **No se crearon cuentas ni se contrataron servicios.**
- Texto de la política de privacidad (asesoría legal).
- Doble opt-in: sí o no (recomendado: sí).
- Revisar la promesa «exclusive early-bird pricing»: es un compromiso comercial que el negocio debe poder cumplir.
