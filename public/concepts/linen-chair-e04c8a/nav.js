/* Small page helpers. Loads on its own so the header menu and the example
   "Get Directions" button work even if the film script is blocked. */
(function () {
  var root = document.documentElement;
  root.classList.add('has-js');

  var menu = document.querySelector('.nav-menu');
  if (menu) {
    var wide = window.matchMedia('(min-width: 900px)');
    var sync = function () { menu.open = wide.matches; };
    sync();
    if (wide.addEventListener) wide.addEventListener('change', sync);
    else if (wide.addListener) wide.addListener(sync);

    menu.addEventListener('click', function (event) {
      if (event.target.closest('.nav-links a') && !wide.matches) menu.open = false;
    });
    document.addEventListener('click', function (event) {
      if (!wide.matches && menu.open && !event.target.closest('.nav-menu')) menu.open = false;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !wide.matches && menu.open) {
        menu.open = false;
        var summary = menu.querySelector('summary');
        if (summary) summary.focus();
      }
    });
  }

  var directions = document.querySelector('.map-directions');
  var demo = document.getElementById('directions-demo');
  if (directions && demo) {
    directions.addEventListener('click', function () {
      var on = demo.classList.toggle('is-on');
      directions.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }
})();
