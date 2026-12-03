/* Promote page: use the Stripe link when set, otherwise fall back to email. */
BOB.settings.then(function (s) {
  var btn = document.getElementById('pay-btn');
  if (s.stripeListingLink) {
    btn.href = s.stripeListingLink;
    btn.target = '_blank';
    btn.rel = 'noopener';
    return;
  }
  btn.textContent = 'Email us to apply';
  btn.href = 'mailto:' + (s.contactEmail || '') + '?subject=' + encodeURIComponent('BuyOrBye partner listing');
  document.getElementById('pay-note').textContent = 'Online checkout is coming soon. Send us your business name, product link and category, and we will reply within 2 working days.';
});
