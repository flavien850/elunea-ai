/* Elunea V42 — charge les outils 3D uniquement lorsque l'utilisateur en a besoin. */
(() => {
  'use strict';
  let viewerModulePromise = null;
  let modelViewerPromise = null;
  const moduleUrl = new URL('./elunea-v22-3d.js?v=22.0', document.baseURI).href;

  function loadViewerModule() {
    const current = window.EluneaV22Viewer;
    if (current && !current.__eluneaV42Proxy && typeof current.loadFile === 'function') {
      return Promise.resolve(current);
    }
    if (!viewerModulePromise) {
      viewerModulePromise = import(moduleUrl).then(() => {
        const api = window.EluneaV22Viewer;
        if (!api || typeof api.loadFile !== 'function' || typeof api.loadUrl !== 'function') {
          throw new Error('Le visualiseur 3D ne s’est pas initialisé correctement.');
        }
        return api;
      }).catch(error => {
        viewerModulePromise = null;
        throw error;
      });
    }
    return viewerModulePromise;
  }

  function loadModelViewer() {
    if (window.customElements && customElements.get('model-viewer')) return Promise.resolve(true);
    if (!window.customElements) return Promise.reject(new Error('Les composants 3D ne sont pas pris en charge par ce navigateur.'));
    if (!modelViewerPromise) {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = 'https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js';
      modelViewerPromise = new Promise((resolve, reject) => {
        script.addEventListener('load', resolve, { once: true });
        script.addEventListener('error', () => reject(new Error('Impossible de charger le moteur d’aperçu 3D. Vérifie la connexion Internet.')), { once: true });
        document.head.append(script);
      }).then(() => customElements.whenDefined('model-viewer')).catch(error => {
        modelViewerPromise = null;
        throw error;
      });
    }
    return modelViewerPromise;
  }

  window.EluneaV22Viewer = {
    __eluneaV42Proxy: true,
    loadFile(...args) { return loadViewerModule().then(api => api.loadFile(...args)); },
    loadUrl(...args) { return loadViewerModule().then(api => api.loadUrl(...args)); },
    clear(...args) { return loadViewerModule().then(api => api.clear(...args)); }
  };

  function reportLoadError(error) {
    const status = document.getElementById('modelStatus');
    if (status) status.textContent = 'Chargement 3D impossible : ' + String(error && error.message || error);
    console.warn('Elunea V42 3D loader:', error);
  }
  function loadQuietly(promise) { promise.catch(reportLoadError); }
  function ensure3D() { return Promise.all([loadViewerModule(), loadModelViewer()]); }

  document.addEventListener('click', event => {
    const tab = event.target.closest && event.target.closest('.studio-tab');
    if (!tab) return;
    if (tab.dataset.studio === 'three') {
      const status = document.getElementById('modelStatus');
      if (status) status.textContent = 'Préparation du visualiseur 3D pour la première ouverture…';
      ensure3D().then(() => {
        if (status && status.textContent.startsWith('Préparation du visualiseur 3D')) {
          status.textContent = 'Visualiseur prêt. Importe un modèle GLB, GLTF, OBJ, STL, PLY, FBX ou 3MF.';
        }
      }).catch(reportLoadError);
    } else if (tab.dataset.studio === 'media' || tab.dataset.studio === 'generate3d') {
      loadQuietly(loadModelViewer());
    }
  });

  const modelUpload = document.getElementById('modelUpload');
  if (modelUpload) {
    modelUpload.addEventListener('change', event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!/\.(glb|gltf)$/i.test(file.name)) {
        loadQuietly(loadViewerModule());
        return;
      }
      const handler = modelUpload.onchange;
      if (typeof handler !== 'function') {
        loadQuietly(loadModelViewer());
        return;
      }
      event.stopImmediatePropagation();
      modelUpload.onchange = null;
      loadModelViewer().then(() => {
        modelUpload.onchange = handler;
        handler.call(modelUpload, event);
      }).catch(error => {
        modelUpload.onchange = handler;
        reportLoadError(error);
      });
    }, true);
  }

  window.eluneaV42Performance = Object.freeze({
    ensure3D,
    ensureModelViewer: loadModelViewer,
    ensureUniversalViewer: loadViewerModule
  });
})();
