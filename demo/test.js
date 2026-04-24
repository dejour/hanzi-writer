var writer;
var isCharVisible;
var isOutlineVisible;
var useEnhancedStroke = false;

function printStrokePoints(data) {
  var pointStrs = data.drawnPath.points.map((point) => `{x: ${point.x}, y: ${point.y}}`);
  console.log(`[${pointStrs.join(', ')}]`);
}

function updateCharacter(enhanced = false) {
  document.querySelector('#target').innerHTML = '';
  useEnhancedStroke = enhanced;

  var character = document.querySelector('.js-char').value;
  window.location.hash = character;
  
  var options = {
    width: 400,
    height: 400,
    renderer: 'svg',
    radicalColor: '#166E16',
    onCorrectStroke: printStrokePoints,
    onMistake: printStrokePoints,
    showCharacter: false,
  };
  
  if (enhanced) {
    options.enhancedStroke = {
      useEnhancedStroke: true,
      minWidthRatio: 0.7,
      maxWidthRatio: 3.0,
      speedSensitivity: 0.4,
      directionSensitivity: 0.5,
      taperLength: 0.1,
    };
    options.drawingWidth = 6;
  }
  
  writer = HanziWriter.create('target', character, options);
  isCharVisible = true;
  isOutlineVisible = true;
  window.writer = writer;
}

window.onload = function () {
  var char = decodeURIComponent(window.location.hash.slice(1));
  if (char) {
    document.querySelector('.js-char').value = char;
  }

  updateCharacter();

  document.querySelector('.js-char-form').addEventListener('submit', function (evt) {
    evt.preventDefault();
    updateCharacter(useEnhancedStroke);
  });

  document.querySelector('.js-toggle').addEventListener('click', function () {
    isCharVisible ? writer.hideCharacter() : writer.showCharacter();
    isCharVisible = !isCharVisible;
  });
  document.querySelector('.js-toggle-hint').addEventListener('click', function () {
    isOutlineVisible ? writer.hideOutline() : writer.showOutline();
    isOutlineVisible = !isOutlineVisible;
  });
  document.querySelector('.js-animate').addEventListener('click', function () {
    writer.animateCharacter();
  });
  document.querySelector('.js-quiz').addEventListener('click', function () {
    updateCharacter(false);
    setTimeout(function() {
      writer.quiz({
        showOutline: true,
      });
    }, 100);
  });
  document.querySelector('.js-enhanced-quiz').addEventListener('click', function () {
    updateCharacter(true);
    setTimeout(function() {
      writer.quiz({
        showOutline: true,
      });
    }, 100);
  });
};
