new Phaser.Game({
  type: Phaser.WEBGL,
  width: 800,
  height: 600,
  canvas: document.querySelector("canvas"),
  physics: {
    default: "arcade"
  },
  scene: []
});
