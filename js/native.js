/* Only does something inside the Android app (it provides window.LNNative). On the normal website this file is a no-op. */
(function () {
  const N = window.LNNative; if (!N) return;
  document.documentElement.classList.add("native-app");
  /* Android WebView has no usable Notification API, so give the site one that shows real phone notifications */
  {
    const Fake = function (title, o) { try { N.notify(String(title || ""), String((o && o.body) || "")); } catch (e) {} };
    Object.defineProperty(Fake, "permission", { get() { try { return N.notifyAllowed() ? "granted" : "default"; } catch (e) { return "default"; } } });
    Fake.requestPermission = () => new Promise((res) => { try { N.requestNotify(); } catch (e) {} setTimeout(() => res(Fake.permission), 1500); });
    window.Notification = Fake;
  }
  /* status bar / navigation bar follow the day / night switch */
  const sync = () => { try { N.setDark(document.documentElement.dataset.mode === "dark"); } catch (e) {} };
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] }); sync();
})();
