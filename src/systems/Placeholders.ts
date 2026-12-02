import Phaser from 'phaser';
import { backgrounds, portraits } from '../assets.manifest';

function paint(scene: Phaser.Scene, key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  draw(texture.context);
  texture.refresh();
}

export function createPlaceholders(scene: Phaser.Scene) {
  for (const { key, width, height } of backgrounds) {
    paint(scene, key, width, height, ctx => {
      const fill = ctx.createLinearGradient(0, 0, width, height);
      fill.addColorStop(0, '#061817');
      fill.addColorStop(.49, '#172a26');
      fill.addColorStop(1, '#564633');
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, width, height);

      const light = ctx.createRadialGradient(1250, 325, 10, 1250, 325, 530);
      light.addColorStop(0, '#caa771bc');
      light.addColorStop(1, '#9e7d4200');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
      if (key === 'rajnagar') {
        ctx.fillStyle = '#091917';
        ctx.beginPath();
        ctx.moveTo(620, 658);
        ctx.lineTo(620, 526);
        ctx.lineTo(843, 526);
        ctx.lineTo(843, 450);
        ctx.lineTo(934, 450);
        ctx.quadraticCurveTo(942, 337, 1056, 302);
        ctx.quadraticCurveTo(1170, 337, 1178, 450);
        ctx.lineTo(1269, 450);
        ctx.lineTo(1269, 526);
        ctx.lineTo(1492, 526);
        ctx.lineTo(1492, 658);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#a38352';
        for (let x = 652; x < 1465; x += 50) ctx.fillRect(x, 552, 8, 51);
        ctx.fillRect(1048, 266, 16, 53);
        const water = ctx.createLinearGradient(0, 658, 0, 900);
        water.addColorStop(0, '#34433a');
        water.addColorStop(1, '#071918');
        ctx.fillStyle = water;
        ctx.fillRect(0, 658, width, 242);
      } else if (key === 'study') {
        ctx.fillStyle = '#182721';
        ctx.fillRect(32, 36, 255, 470);
        ctx.fillStyle = '#806645';
        for (let y = 80; y < 493; y += 78) ctx.fillRect(52, y, 215, 8);
        ctx.fillRect(1374, 369, 136, 361);
        ctx.fillStyle = '#967b54';
        ctx.fillRect(1110, 59, 227, 324);
        ctx.fillRect(1431, 69, 124, 151);
        ctx.fillStyle = '#4b3528';
        ctx.fillRect(307, 567, 980, 232);
        ctx.fillStyle = '#a78759';
        ctx.fillRect(296, 563, 1000, 20);
        ctx.fillRect(1074, 637, 189, 59);
        ctx.fillStyle = '#1e2d26';
        ctx.fillRect(648, 517, 328, 47);
      } else if (key === 'chamber' || key === 'oath') {
        ctx.fillStyle = '#ae86455e';
        for (const x of [760, 950, 1140, 1330]) {
          ctx.beginPath();
          ctx.arc(x + 68, 170, 68, Math.PI, 2 * Math.PI);
          ctx.lineTo(x + 136, 592);
          ctx.lineTo(x, 592);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#2f241c';
        if (key === 'chamber') {
          for (const y of [595, 650, 727, 830]) {
            ctx.fillRect(210 - (y - 595) * .62, y, 435, 26);
            ctx.fillRect(960, y, 490 + (y - 595) * .5, 26);
          }
        } else {
          ctx.fillRect(755, 642, 579, 162);
          ctx.fillStyle = '#bd9560';
          ctx.fillRect(725, 621, 637, 22);
        }
      } else if (key === 'corridor') {
        ctx.fillStyle = '#d8ae71ad';
        ctx.fillRect(1083, 92, 141, 574);
        ctx.fillStyle = '#172923';
        ctx.fillRect(1100, 108, 108, 557);
        ctx.fillStyle = '#ba915666';
        ctx.beginPath();
        ctx.moveTo(1199, 662);
        ctx.lineTo(1224, 662);
        ctx.lineTo(1414, 900);
        ctx.lineTo(683, 900);
        ctx.fill();
      } else {
        ctx.fillStyle = '#d7b88764';
        ctx.fillRect(974, 86, 483, 495);
        ctx.strokeStyle = '#212c25';
        ctx.lineWidth = 17;
        for (let x = 1010; x < 1460; x += 135) {
          ctx.beginPath();
          ctx.moveTo(x, 82);
          ctx.lineTo(x, 581);
          ctx.stroke();
        }
        ctx.fillStyle = '#c0a780';
        ctx.beginPath();
        ctx.moveTo(842, 658);
        ctx.lineTo(1390, 611);
        ctx.lineTo(1542, 797);
        ctx.lineTo(710, 797);
        ctx.fill();
        ctx.fillStyle = '#182622';
        ctx.fillRect(709, 793, 834, 35);
      }
    });
  }

  for (const portrait of portraits) {
    paint(scene, portrait.key, portrait.width, portrait.height, ctx => {
      const { label, width, height, style, expression } = portrait;
      const elderly = style === 'devrani' || style === 'bhairav' || style === 'sudhakar';
      const reporter = style === 'meera' || style === 'madhavi' || style === 'leela' || style === 'varman';
      const distressed = expression === 'troubled' || expression === 'weary';
      const halo = ctx.createRadialGradient(339, 310, 90, 339, 310, 278);
      halo.addColorStop(0, '#c1995163');
      halo.addColorStop(1, '#c1995100');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(320, 320);
      ctx.rotate(distressed ? -.075 : .02);
      const silhouette = ctx.createLinearGradient(-210, 190, 185, -155);
      silhouette.addColorStop(0, '#071716');
      silhouette.addColorStop(.6, '#1a302c');
      silhouette.addColorStop(1, elderly ? '#b9a17b' : '#8a7050');
      ctx.fillStyle = silhouette;
      ctx.strokeStyle = '#b190607a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-250, 350);
      ctx.quadraticCurveTo(-244, 200, -158, 174);
      ctx.lineTo(-69, 137);
      ctx.lineTo(-58, 93);
      ctx.bezierCurveTo(-140, 41, -146, -83, -89, -134);
      ctx.bezierCurveTo(-48, -170, 46, -180, 88, -118);
      ctx.quadraticCurveTo(110, -92, 107, -40);
      ctx.lineTo(133, 4);
      ctx.lineTo(107, 16);
      ctx.quadraticCurveTo(107, 83, 47, 95);
      ctx.lineTo(51, 137);
      ctx.lineTo(162, 172);
      ctx.quadraticCurveTo(235, 199, 250, 350);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = elderly ? '#b7aa89' : '#10201d';
      ctx.beginPath();
      ctx.moveTo(-104, -40);
      ctx.bezierCurveTo(-155, -146, -43, -186, 44, -160);
      ctx.quadraticCurveTo(82, -151, 95, -107);
      ctx.quadraticCurveTo(65, -104, 26, -124);
      ctx.quadraticCurveTo(-22, -107, -63, -102);
      ctx.lineTo(-74, reporter ? 104 : -28);
      if (reporter) ctx.lineTo(-125, 155);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2b3128';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(62, distressed ? -26 : -42);
      ctx.quadraticCurveTo(76, -49, 94, -39);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(82, 56);
      ctx.lineTo(103, distressed ? 53 : 49);
      ctx.stroke();
      if (elderly) {
        ctx.strokeStyle = '#c4a976';
        ctx.lineWidth = 3;
        ctx.strokeRect(52, -43, 48, 28);
        ctx.beginPath();
        ctx.moveTo(53, -38);
        ctx.lineTo(-63, -55);
        ctx.stroke();
      }
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.font = '24px Georgia';
      ctx.fillStyle = '#e4c28f';
      ctx.fillText(label, width / 2, 717);
    });
  }
  paint(scene, 'stage-light', 512, 512, ctx => {
    const glow = ctx.createRadialGradient(256, 256, 6, 256, 256, 254);
    glow.addColorStop(0, '#f8c085a6');
    glow.addColorStop(.38, '#d197595d');
    glow.addColorStop(1, '#d1975900');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
  });
  paint(scene, 'stage-rays', 1280, 720, ctx => {
    ctx.translate(1170, 34);
    for (const [angle, width, opacity] of [[.46, 155, .14], [.69, 105, .11], [.83, 71, .065]] as const) {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(width / 2, 620);
      const shaft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shaft.addColorStop(0, '#f6c88a');
      shaft.addColorStop(.95, '#edba7509');
      shaft.addColorStop(1, '#edba7500');
      ctx.globalAlpha = opacity;
      ctx.fillStyle = shaft;
      ctx.fillRect(-1, 0, 2, 1);
      ctx.restore();
    }
  });
  paint(scene, 'grain', 192, 192, ctx => {
    const data = ctx.createImageData(192, 192);
    for (let i = 0; i < data.data.length; i += 4) {
      const shade = Math.random() > .5 ? 255 : 0;
      data.data[i] = shade;
      data.data[i + 1] = shade;
      data.data[i + 2] = shade;
      data.data[i + 3] = Math.random() * 43;
    }
    ctx.putImageData(data, 0, 0);
  });
  paint(scene, 'vignette', 1280, 720, ctx => {
    const shade = ctx.createRadialGradient(665, 308, 208, 640, 350, 740);
    shade.addColorStop(0, '#04100f00');
    shade.addColorStop(1, '#020909eb');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1280, 720);
  });
}
