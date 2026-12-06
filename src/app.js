// Contact page only: turns "user (at) domain" into a mailto link and adds a
// "copy address" button. No dependencies, no storage, no network requests.
// All texts come from data- attributes written by scripts/build.mjs.
(function () {
  'use strict';
  var box = document.querySelector('[data-email]');
  var status = document.querySelector('[data-copy-status]');
  if (!box || !status) { return; }

  var address = box.getAttribute('data-user') + '@' + box.getAttribute('data-domain');

  var link = document.createElement('a');
  link.href = 'mailto:' + address;
  link.textContent = address;
  box.textContent = '';
  box.appendChild(link);

  function say(text) {
    status.textContent = '';
    window.setTimeout(function () { status.textContent = text; }, 50);
  }

  function fail() {
    var selection = window.getSelection && window.getSelection();
    if (selection) { selection.selectAllChildren(link); }
    say(box.getAttribute('data-failed'));
  }

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-button';
  button.textContent = box.getAttribute('data-copy');
  button.addEventListener('click', function () {
    if (!navigator.clipboard || !navigator.clipboard.writeText) { fail(); return; }
    navigator.clipboard.writeText(address).then(function () {
      say(box.getAttribute('data-copied'));
    }, fail);
  });
  box.parentNode.insertBefore(button, box.nextSibling);
}());
