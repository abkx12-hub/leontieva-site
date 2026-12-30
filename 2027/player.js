(() => {
  const film = document.querySelector('.film');
  const video = film.querySelector('video');
  const watch = film.querySelector('.watch');
  if (!video.canPlayType('video/mp4')) return;
  function showControls() {
    watch.hidden = true;
    video.controls = true;
  }
  video.controls = false;
  watch.hidden = false;
  watch.addEventListener('click', () => {
    video.muted = false;
    showControls();
    video.focus({preventScroll:true});
    const play = video.play();
    if (play) play.catch(showControls);
  });
  video.addEventListener('play', showControls);
  video.addEventListener('error', showControls);
})();
