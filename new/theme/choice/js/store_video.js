(function () {
    'use strict';

    var section = document.getElementById('sky_video');
    if (!section) return;

    var frame = section.querySelector('.sv_frame');
    var poster = section.querySelector('.sv_poster');
    var holder = document.getElementById('sky_video_player');
    var videoId = holder.getAttribute('data-youtube-id');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var player = null;
    var loading = false;
    var ready = false;
    var failed = false;
    var inView = false;
    var playOnReady = false;
    var userPaused = false;
    var autoPausing = false;
    var loadTimeout;
    var frameResizeObserver;
    var embedScale = 1;

    // 플레이어를 열 수 없으면 썸네일에서 YouTube로 이동할 수 있게 한다.
    function showFallback() {
        clearTimeout(loadTimeout);
        failed = true;
        ready = false;
        embedScale = 1;
        frame.removeAttribute('data-embed-scale');
        if (frameResizeObserver) frameResizeObserver.disconnect();
        window.removeEventListener('resize', resizePlayer);
        section.classList.add('is-error');
        poster.hidden = false;
        poster.setAttribute('aria-label', '유튜브에서 초이스스키샵 매장 영상 보기');
        if (player) player.destroy();
    }

    // 사용자 재생 상태를 유지하면서 화면과 탭이 보일 때만 자동 재생한다.
    function updatePlayback() {
        if (!ready) return;

        var state = player.getPlayerState();
        if (inView && !document.hidden) {
            if (!userPaused && !reduceMotion && !autoPausing &&
                (state === YT.PlayerState.UNSTARTED || state === YT.PlayerState.CUED ||
                    state === YT.PlayerState.PAUSED)) {
                player.playVideo();
            }
        } else if (state === YT.PlayerState.PLAYING || state === YT.PlayerState.BUFFERING) {
            autoPausing = true;
            player.pauseVideo();
        }
    }

    // 실제 보이는 화면을 기준으로 영상이 화면 밖에 있으면 배율을 원복한다.
    function syncEmulatedFrame() {
        if (embedScale === 1) {
            if (frame.hasAttribute('data-embed-scale')) {
                frame.removeAttribute('data-embed-scale');
            }
            return;
        }

        var bounds = frame.getBoundingClientRect();
        var viewport = window.visualViewport;
        var left = viewport ? viewport.offsetLeft : 0;
        var top = viewport ? viewport.offsetTop : 0;
        var right = left + (viewport ? viewport.width : document.documentElement.clientWidth);
        var bottom = top + (viewport ? viewport.height : document.documentElement.clientHeight);
        var visibleWidth = Math.max(0, Math.min(bounds.right, right) - Math.max(bounds.left, left));
        var visibleHeight = Math.max(0, Math.min(bounds.bottom, bottom) - Math.max(bounds.top, top));
        var ratio = bounds.width && bounds.height ? visibleWidth * visibleHeight / (bounds.width * bounds.height) : 0;
        var scale = ratio > 0 ? String(embedScale) : null;

        if (frame.getAttribute('data-embed-scale') !== scale) {
            if (scale) {
                frame.setAttribute('data-embed-scale', scale);
            } else {
                frame.removeAttribute('data-embed-scale');
            }
        }

        var visible = ratio >= 0.35;
        if (inView !== visible) {
            inView = visible;
            updatePlayback();
        }
    }

    // 모바일 에뮬레이션에서 물리 픽셀 배율이 다를 때만 영상 프레임을 보정한다.
    function resizePlayer(entries) {
        var entry = entries && entries[0];
        var pixelBox = entry && entry.devicePixelContentBoxSize && entry.devicePixelContentBoxSize[0];
        if (pixelBox && pixelBox.inlineSize > 0) {
            var expectedWidth = entry.contentRect.width * window.devicePixelRatio;
            embedScale = Math.abs(expectedWidth - pixelBox.inlineSize) > 1 ? expectedWidth / pixelBox.inlineSize : 1;
        }

        syncEmulatedFrame();

        if (ready && frame.clientWidth && frame.clientHeight) {
            player.setSize(frame.clientWidth, frame.clientHeight);
        }
    }

    // YouTube 기본 재생, 음량, 전체화면 컨트롤이 있는 플레이어를 만든다.
    function createPlayer() {
        if (failed || player) return;

        player = new YT.Player(holder, {
            host: 'https://www.youtube-nocookie.com',
            videoId: videoId,
            width: frame.clientWidth,
            height: frame.clientHeight,
            playerVars: {
                controls: 1,
                playsinline: 1,
                loop: 1,
                playlist: videoId,
                rel: 0,
                origin: window.location.origin
            },
            events: {
                onReady: function (event) {
                    clearTimeout(loadTimeout);
                    ready = true;
                    var iframe = event.target.getIframe();
                    iframe.setAttribute('title', '초이스스키샵 매장 둘러보기 영상');
                    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
                    iframe.setAttribute('allowfullscreen', '');
                    resizePlayer();
                    if (document.activeElement === poster) iframe.focus();
                    poster.hidden = true;
                    event.target.mute();
                    if (playOnReady && !document.hidden) {
                        event.target.playVideo();
                    } else {
                        updatePlayback();
                    }
                },
                onStateChange: function (event) {
                    if (event.data === YT.PlayerState.PLAYING) {
                        userPaused = false;
                        updatePlayback();
                    } else if (event.data === YT.PlayerState.PAUSED) {
                        if (autoPausing) {
                            autoPausing = false;
                            updatePlayback();
                        } else {
                            userPaused = true;
                        }
                    }
                },
                onError: showFallback
            }
        });
    }

    // 영상이 가까워지거나 사용자가 눌렀을 때만 YouTube API를 요청한다.
    function loadPlayer() {
        if (loading) return;
        loading = true;
        loadTimeout = setTimeout(showFallback, 15000);

        if (window.YT && window.YT.Player) {
            createPlayer();
            return;
        }

        var previousReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () {
            if (previousReady) previousReady();
            createPlayer();
        };
        var script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = showFallback;
        document.head.appendChild(script);
    }

    poster.addEventListener('click', function (event) {
        if (failed || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        playOnReady = true;
        loadPlayer();
    });

    if ('ResizeObserver' in window) {
        frameResizeObserver = new ResizeObserver(resizePlayer);
        frameResizeObserver.observe(frame);
    } else {
        window.addEventListener('resize', resizePlayer);
    }

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            if (embedScale !== 1) {
                syncEmulatedFrame();
                return;
            }

            var entry = entries[0];
            inView = entry.isIntersecting && entry.intersectionRatio >= 0.35;
            updatePlayback();
        }, { threshold: [0, 0.35] }).observe(frame);

        if (!reduceMotion) {
            var nearby = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) {
                    loadPlayer();
                    nearby.disconnect();
                }
            }, { rootMargin: '600px 0px' });
            nearby.observe(frame);
        }
    } else {
        inView = true;
    }

    window.addEventListener('scroll', syncEmulatedFrame, { passive:true });
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncEmulatedFrame);
        window.visualViewport.addEventListener('scroll', syncEmulatedFrame);
    }
    document.addEventListener('visibilitychange', updatePlayback);
})();
