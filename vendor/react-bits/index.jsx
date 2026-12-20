'use client';
import Aurora from './Aurora';
import Grainient from './Grainient';
import Heatwave from './Heatwave';
import LineSpiral from './LineSpiral';

export default function Backdrop({ effect, colors, light }) {
  const common = { dpr: 1, intro: false, mouseInteraction: true, speed: 0.65, lightMode: light };
  switch (effect) {
    case 'aurora': return <Aurora {...common} colorStops={colors} />;
    case 'spiral': return <LineSpiral {...common} colors={colors} />;
    case 'grainient': return <Grainient {...common} colors={colors} />;
    case 'heatwave': return <Heatwave {...common} colors={colors} source="top" />;
  }
}
