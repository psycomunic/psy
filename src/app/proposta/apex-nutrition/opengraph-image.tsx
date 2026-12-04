import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Diagnóstico e Proposta Comercial · Apex Nutrition · Psy Comunic';

const MARINHO = '#101F3F';
const MARINHO_FUNDO = '#0B1730';
const MAGENTA = '#E4155F';
const MAGENTA_TEXTO = '#FF6B96';
const VERDE = '#4ADE80';
const NEVE = '#E8ECF5';
const CINZA = '#93A0BC';

export default function ImagemDiagnosticoApex() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: `linear-gradient(140deg, ${MARINHO} 0%, ${MARINHO_FUNDO} 100%)`,
          padding: '64px 72px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -240,
            right: -160,
            width: 700,
            height: 700,
            borderRadius: 9999,
            background: `radial-gradient(circle, ${MAGENTA}55 0%, transparent 70%)`,
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: '#fff', letterSpacing: -1.5 }}>
            Psy
          </div>
          <div style={{ width: 2, height: 26, background: MAGENTA }} />
          <div style={{ fontSize: 19, color: CINZA, letterSpacing: 6 }}>COMUNIC</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 20, color: MAGENTA_TEXTO, letterSpacing: 4 }}>
            DIAGNÓSTICO & PROPOSTA COMERCIAL
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 20,
              fontSize: 82,
              fontWeight: 800,
              color: '#fff',
              lineHeight: 1.04,
              letterSpacing: -2.5,
            }}
          >
            Apex Nutrition
          </div>
          <div style={{ display: 'flex', marginTop: 18, fontSize: 26, color: NEVE }}>
            Auditoria real com prints · Estratégia UAU Box · Influência + Tráfego Pago
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              padding: '8px 18px',
              borderRadius: 999,
              background: 'rgba(74, 222, 128, 0.14)',
              color: VERDE,
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            Apresentação interativa exclusiva
          </div>
          <div style={{ fontSize: 19, color: CINZA }}>psycomunic.com.br</div>
        </div>
      </div>
    ),
    size,
  );
}
