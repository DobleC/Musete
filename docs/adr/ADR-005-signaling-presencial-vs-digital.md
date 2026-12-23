# ADR-005: Señas Presenciales por Defecto con Modo Digital Opcional en Sala

- **Estado:** Aceptado
- **Fecha:** 2026-12-20

## Contexto
En el Mus, las señas entre compañeros son esenciales, pero en **Musete** el caso de uso principal son 4 personas sentadas físicamente en la misma mesa mirándose a la cara. Saturar la pantalla con botones de señas o permitir señas invisibles por red cuando están frente a frente alteraría la esencia presencial del juego, aunque sí se necesitan cuando participan Bots o si una mesa decide habilitarlas expresamente.

## Decisión
Definir el parámetro `signalsMode: 'PRESENCIAL_FISICO' | 'DIGITAL_TACTIL'` dentro de `RoomRulesConfig`:
1. **Por defecto (`PRESENCIAL_FISICO`):**
   - Las señas se hacen en la vida real mirándose a la cara.
   - No se muestran botones de emisión de señas digitales durante la mano para mantener el tapete limpio.
   - Se incluye un botón discreto de consulta ("Chuleta de Señas Oficiales") con las señas reglamentarias (2 Reyes, 3 Reyes, 2 Ases, 3 Ases, Duples, Medias, 31, 30 al Punto, Ciego) para ayudar a jugadores novatos.
2. **Opcional en Sala o con Bots (`DIGITAL_TACTIL`):**
   - El creador de la sala puede activar un interruptor ("Permitir señas en la app") o se habilita para comunicarse con compañeros Bot.
   - Cuando un jugador emite una seña digital a su compañero, se muestra una animación sutil con ventana de intercepción: si un oponente pulsa "¡Seña cazada!" durante la ventana de exposición (`1.5s`), la seña queda descubierta públicamente.
