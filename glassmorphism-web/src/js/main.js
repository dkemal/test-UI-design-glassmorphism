// Interactions basiques pour l'application : login/logout, éditeur, lecteur audio, toggle sidebar

document.addEventListener('DOMContentLoaded', () => {
		// Elements
		const toggleSidebar = document.getElementById('toggleSidebar');
		const sidebar = document.querySelector('.sidebar');
		const loginBtn = document.getElementById('loginBtn');
		const logoutBtn = document.getElementById('logoutBtn');
		const userDisplay = document.getElementById('userDisplay');
		const loginModal = document.getElementById('loginModal');
		const loginForm = document.getElementById('loginForm');
		const cancelLogin = document.getElementById('cancelLogin');

		const saveBtn = document.getElementById('saveBtn');
		const loadBtn = document.getElementById('loadBtn');
		const clearBtn = document.getElementById('clearBtn');
		const editorArea = document.getElementById('editorArea');
		const saveStatus = document.getElementById('saveStatus');

		const audioFile = document.getElementById('audioFile');
		const audio = document.getElementById('audio');
		const playPause = document.getElementById('playPause');
		const seek = document.getElementById('seek');
		const volume = document.getElementById('volume');

		// Sidebar toggle avec animation (guard)
		if (toggleSidebar && sidebar) {
			toggleSidebar.addEventListener('click', () => {
				sidebar.classList.toggle('active');
			});
		}

		// Login / Logout
		function setUser(name) {
			if (name) {
				userDisplay.textContent = name;
				if (loginBtn) loginBtn.style.display = 'none';
				if (logoutBtn) logoutBtn.style.display = '';
				localStorage.setItem('glass_user', name);
			} else {
				if (userDisplay) userDisplay.textContent = 'Invité';
				if (loginBtn) loginBtn.style.display = '';
				if (logoutBtn) logoutBtn.style.display = 'none';
				localStorage.removeItem('glass_user');
				// Rediriger vers la page de login
				window.location.href = 'login.html';
			}
		}

		const existingUser = localStorage.getItem('glass_user');
		if (existingUser) setUser(existingUser);

		if (loginBtn && loginModal) loginBtn.addEventListener('click', () => { loginModal.style.display = 'flex'; });
		if (cancelLogin && loginModal) cancelLogin.addEventListener('click', () => { loginModal.style.display = 'none'; });

		if (loginForm) {
			loginForm.addEventListener('submit', (e) => {
				e.preventDefault();
				const name = document.getElementById('username').value.trim();
				if (name) {
					setUser(name);
					loginModal.style.display = 'none';
					loginForm.reset();
				}
			});
		}

		if (logoutBtn) logoutBtn.addEventListener('click', () => { setUser(null); });

		// Audio player (guarded: some builds replace the native audio with custom controls)
		if (audioFile || audio || playPause || seek || volume) {
			if (audioFile && audio) {
				audioFile.addEventListener('change', (e) => {
					const file = e.target.files && e.target.files[0];
					if (!file || !audio) return;
					const url = URL.createObjectURL(file);
					audio.src = url;
					audio.load();
				});
			}

			if (playPause && audio) {
				playPause.addEventListener('click', () => {
					if (audio.paused) {
						audio.play();
						playPause.innerHTML = '<i class="fas fa-pause"></i>';
					} else {
						audio.pause();
						playPause.innerHTML = '<i class="fas fa-play"></i>';
					}
				});

				audio.addEventListener('timeupdate', () => {
					if (audio.duration && seek) {
						seek.max = Math.floor(audio.duration);
						seek.value = Math.floor(audio.currentTime);
					}
				});
			}

			if (seek && audio) seek.addEventListener('input', () => { audio.currentTime = seek.value; });
			if (volume && audio) volume.addEventListener('input', () => { audio.volume = volume.value; });
		}

			// Audio progress & waveform UI
			const progressEl = document.getElementById('audioProgress');
			const progressFill = document.getElementById('audioProgressFill');
			const waveformEl = document.getElementById('audioWaveform');

			function setWavePlaying(on) {
				if (!waveformEl) return;
				if (on) waveformEl.classList.add('playing'); else waveformEl.classList.remove('playing');
			}

			if (audio && progressEl && progressFill) {
				const updateProgress = () => {
					const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
					progressFill.style.width = pct + '%';
					progressEl.setAttribute('aria-valuenow', Math.floor(pct));
				};

				audio.addEventListener('timeupdate', updateProgress);
				audio.addEventListener('loadedmetadata', updateProgress);
				audio.addEventListener('play', () => setWavePlaying(true));
				audio.addEventListener('pause', () => setWavePlaying(false));

				progressEl.addEventListener('click', (e) => {
					const rect = progressEl.getBoundingClientRect();
					const p = (e.clientX - rect.left) / rect.width;
					if (isFinite(p) && audio.duration) audio.currentTime = p * audio.duration;
				});
			}

		// Simple routing from sidebar
		document.querySelectorAll('.sidebar a[data-section]').forEach(a => {
			a.addEventListener('click', (e) => {
				e.preventDefault();
				const section = a.dataset.section;
				document.querySelectorAll('.content .pane').forEach(p => p.style.display = 'none');
				const el = document.getElementById(section);
				if (el) el.style.display = '';
			});
		});

		// Show editor by default
		const editorEl = document.getElementById('editor');
		if (editorEl) editorEl.style.display = '';
		const playerEl = document.getElementById('player');
		if (playerEl) playerEl.style.display = '';

		// Resizable annotations column
		(function setupAnnotationsResizer(){
			const divider = document.getElementById('annotationDivider');
			const annotations = document.querySelector('.annotations');
			const container = document.querySelector('.editor-with-annotations');
			if (!divider || !annotations || !container) return;

			// Apply stored width if present, otherwise apply default from CSS var
			const stored = localStorage.getItem('annotationsWidth');
			if (stored) {
				annotations.style.width = stored + 'px';
				container.style.setProperty('--annotations-width', stored + 'px');
			} else {
				// read default var from container and apply as explicit width so drag/slider syncs
				const cssVar = getComputedStyle(container).getPropertyValue('--annotations-width');
				if (cssVar) {
					const parsed = parseInt(cssVar.trim().replace('px',''), 10);
					if (!isNaN(parsed)) {
						annotations.style.width = parsed + 'px';
					}
				}
			}

			// Slider and buttons to adjust width programmatically
			const slider = document.getElementById('annotationsWidthRange');
			const incBtn = document.getElementById('incAnn');
			const decBtn = document.getElementById('decAnn');
			const updateSliderLimits = () => {
				if (!slider) return;
				const maxAllowed = Math.max(200, Math.floor((container.clientWidth || window.innerWidth) * 0.6));
				slider.max = maxAllowed;
				slider.min = minW;
				// set current value
				const currentW = parseInt(getComputedStyle(annotations).width, 10) || 120;
				slider.value = currentW;
			};
			updateSliderLimits();
			window.addEventListener('resize', updateSliderLimits);

			if (slider) {
				slider.addEventListener('input', (e) => {
					const val = parseInt(e.target.value, 10);
					annotations.style.width = val + 'px';
					container.style.setProperty('--annotations-width', val + 'px');
				});
				slider.addEventListener('change', (e) => {
					const val = parseInt(e.target.value, 10);
					localStorage.setItem('annotationsWidth', val);
				});
			}

			if (incBtn) incBtn.addEventListener('click', () => {
				const step = 8;
				const cur = parseInt(getComputedStyle(annotations).width, 10) || 120;
				const maxAllowed = parseInt(slider ? slider.max : maxW, 10) || maxW;
				const next = Math.min(maxAllowed, cur + step);
				annotations.style.width = next + 'px';
				container.style.setProperty('--annotations-width', next + 'px');
				if (slider) slider.value = next;
				localStorage.setItem('annotationsWidth', next);
			});
			if (decBtn) decBtn.addEventListener('click', () => {
				const step = 8;
				const cur = parseInt(getComputedStyle(annotations).width, 10) || 120;
				const next = Math.max(minW, cur - step);
				annotations.style.width = next + 'px';
				container.style.setProperty('--annotations-width', next + 'px');
				if (slider) slider.value = next;
				localStorage.setItem('annotationsWidth', next);
			});

			let isDragging = false;
			let startX = 0;
			let startWidth = 0;

			const minW = 80; // minimal column width
			const maxW = Math.max(200, Math.floor((container.clientWidth || window.innerWidth) * 0.6));

			const onMove = (e) => {
				if (!isDragging) return;
				const clientX = e.touches ? e.touches[0].clientX : e.clientX;
				let dx = startX - clientX; // dragging left increases width
				let newWidth = startWidth + dx;
				// clamp
				newWidth = Math.max(minW, Math.min(maxW, newWidth));
				annotations.style.width = newWidth + 'px';
				container.style.setProperty('--annotations-width', newWidth + 'px');
				if (slider) slider.value = newWidth;
			};

			const stopDrag = () => {
				if (!isDragging) return;
				isDragging = false;
				document.body.style.cursor = '';
				document.removeEventListener('mousemove', onMove);
				document.removeEventListener('touchmove', onMove);
				document.removeEventListener('mouseup', stopDrag);
				document.removeEventListener('touchend', stopDrag);
				// persist
				const w = parseInt(getComputedStyle(annotations).width, 10);
				localStorage.setItem('annotationsWidth', w);
				if (slider) slider.value = w;
			};

			divider.addEventListener('mousedown', (e) => {
				isDragging = true;
				startX = e.clientX;
				startWidth = annotations.getBoundingClientRect().width;
				document.body.style.cursor = 'col-resize';
				document.addEventListener('mousemove', onMove);
				document.addEventListener('mouseup', stopDrag);
				e.preventDefault();
			});
			divider.addEventListener('touchstart', (e) => {
				isDragging = true;
				startX = e.touches[0].clientX;
				startWidth = annotations.getBoundingClientRect().width;
				document.body.style.cursor = 'col-resize';
				document.addEventListener('touchmove', onMove, {passive:false});
				document.addEventListener('touchend', stopDrag);
				e.preventDefault();
			});

			// Reset button (restore default and clear persisted value)
			const resetBtn = document.getElementById('resetAnnotationsWidth');
			if (resetBtn) {
				resetBtn.addEventListener('click', () => {
					const defaultW = 120;
					annotations.style.width = defaultW + 'px';
					container.style.setProperty('--annotations-width', defaultW + 'px');
					localStorage.removeItem('annotationsWidth');
				});
			}
		})();
	});