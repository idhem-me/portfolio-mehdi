'use client';
import Aurora from './Aurora';
import Grainient from './Grainient';
import Heatwave from './Heatwave';
import LineSpiral from './LineSpiral';

export default function Backdrop({ effect, colors, light }) {
  const common = { dpr: 1, intro: false, mouseInteraction: false, lightMode: light };
  switch (effect) {
    case 'aurora': return <Aurora {...common} colorStops={colors} />;
    case 'spiral': return <LineSpiral {...common} colors={colors} clickBurst={false} />;
    case 'grainient': return <Grainient {...common} colors={colors} interactive={false} clickSwirl={false} />;
    case 'heatwave': return <Heatwave {...common} colors={colors} clickWave={false} />;
  }
}
