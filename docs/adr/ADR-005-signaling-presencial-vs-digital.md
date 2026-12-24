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
2. **Opcional en Sala o con CPUs (`DIGITAL_TACTIL`):**
   - El creador de la sala puede activar un interruptor ("Señas entre compañeros: Táctiles") y se activa automáticamente cuando juega 1 humano acompañado de 3 CPUs.
   - Está prohibido mentir en las señas: el motor (`isSignalValidForHand`) y la interfaz validan que solo puedan emitirse señas veraces acordes a los 4 naipes de la mano.
   - Cuando un jugador o CPU emite una seña digital a su compañero, se abre una ventana de exposición: si un oponente pulsa "Cazar seña" (o una CPU rival la intercepta estocásticamente) antes de que se cierre o se renueven las cartas en el descarte, la seña queda descubierta públicamente.
