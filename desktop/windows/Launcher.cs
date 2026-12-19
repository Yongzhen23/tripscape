using System;
using System.Drawing;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("此程 Tripscape")]
[assembly: AssemblyProduct("此程 Tripscape")]
[assembly: AssemblyDescription("此程旅行目的地指南 · Windows 在线版")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace Tripscape {
    internal static class Launcher {
        internal static readonly string BaseFolder = AppDomain.CurrentDomain.BaseDirectory;
        internal const string Entry = "https://tripscape.pages.dev/";
        internal const string Title = "此程 Tripscape";

        [STAThread]
        private static void Main() {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try {
                var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Tripscape", "Desktop", "Online");
                using (var window = new TripWindow(profile)) Application.Run(window);
            } catch (Exception error) {
                Fallback(error);
            }
        }

        internal static void Fallback(Exception error) {
            var line = "此程未能启动，建议检查是否已完整解压，以及系统是否有 Microsoft Edge WebView2 运行时。";
            if (MessageBox.Show(line + "\n\n" + error.Message + "\n\n改用默认浏览器打开此程吗？", Title, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes) {
                try {
                    Process.Start(new ProcessStartInfo(Entry) { UseShellExecute = true });
                } catch (Exception) {
                    MessageBox.Show("可以用浏览器访问 " + Entry, Title);
                }
            }
        }
    }

    internal sealed class TripWindow : Form {
        internal const string Host = "tripscape.pages.dev";
        private readonly string profile;
        private readonly WebView2 view;
        readonly ToolStrip toolbar;
        readonly ToolStripButton back, next, refresh;
        readonly Panel notice;
        readonly Label message;
        readonly Button retry;
        CoreWebView2 web;
        string lastPage = Launcher.Entry;
        ulong activeNavigation;
        readonly Color brand = Color.FromArgb(9, 88, 72);
        private bool inFullScreen;
        private Rectangle normalBounds;
        private FormWindowState previousState;

        internal TripWindow(string profilePath) {
            profile = profilePath;
            Text = Launcher.Title;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(251, 250, 244);
            StartPosition = FormStartPosition.CenterScreen;
            var area = Screen.FromPoint(Cursor.Position).WorkingArea;
            var scale = 1.0;
            using (var g = Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96.0;
            MinimumSize = new Size(480, 420);
            Size = new Size(Math.Min((int)(1470 * scale), (int)(area.Width * 0.94)), Math.Min((int)(948 * scale), (int)(area.Height * 0.94)));
            view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
            Controls.Add(view);
            notice = new Panel { Dock = DockStyle.Fill, BackColor = BackColor };
            message = new Label { AutoSize = true, Font = new Font("Microsoft YaHei UI", 12), ForeColor = brand, Text = "正在打开此程…" };
            retry = new Button { Text = "重新连接", Visible = false, AutoSize = true, BackColor = brand, ForeColor = Color.White,
                                 Padding = new Padding(16, 6, 16, 6), FlatStyle = FlatStyle.Flat, Font = new Font("Microsoft YaHei UI", 10) };
            retry.Click += (s, e) => ReloadPage();
            notice.Controls.AddRange(new Control[] { message, retry });
            notice.Resize += (s, e) => CenterMessage();
            Controls.Add(notice);

            toolbar = new ToolStrip { Dock = DockStyle.Top, GripStyle = ToolStripGripStyle.Hidden, BackColor = BackColor,
                                      ForeColor = brand, RenderMode = ToolStripRenderMode.System, Padding = new Padding(8, 1, 6, 1) };
            back = Tool("\uE72B", "后退  Alt + ←", () => web.GoBack());
            next = Tool("\uE72A", "前进  Alt + →", () => web.GoForward());
            refresh = Tool("\uE72C", "刷新  F5", ReloadPage);
            back.Enabled = next.Enabled = refresh.Enabled = false;
            Tool("\uE80F", "此程首页", () => { if (web != null) web.Navigate(Launcher.Entry); });
            var browser = Tool("\uE8A7", "在浏览器中打开当前页面", () => {
                Uri uri;
                if (web != null && Uri.TryCreate(web.Source, UriKind.Absolute, out uri) && IsLocal(uri))
                    External(uri);
                else External(new Uri(Launcher.Entry));
            });
            browser.Alignment = ToolStripItemAlignment.Right;
            toolbar.Items.Add(new ToolStripLabel(" tripscape.pages.dev") { Font = new Font("Segoe UI", 9), ForeColor = Color.FromArgb(76, 105, 94) });
            Controls.Add(toolbar);
            notice.BringToFront();
            Shown += Initialize;
        }

        ToolStripButton Tool(string glyph, string tip, Action action) {
            var button = new ToolStripButton(glyph) { AccessibleName = tip, ToolTipText = tip, Font = new Font("Segoe MDL2 Assets", 11),
                                                      Padding = new Padding(6, 4, 6, 4), DisplayStyle = ToolStripItemDisplayStyle.Text };
            button.Click += (s, e) => action();
            toolbar.Items.Add(button);
            return button;
        }
        void CenterMessage() {
            message.Location = new Point((notice.Width - message.Width) / 2, (notice.Height - message.Height) / 2 - 22);
            retry.Location = new Point((notice.Width - retry.Width) / 2, message.Bottom + 24);
        }
        void ReloadPage() {
            if (web == null) return;
            if (retry.Visible) web.Navigate(lastPage);
            else web.Reload();
        }
        void ShowFailure() {
            SetFullScreen(false);
            message.Text = "暂时连不上此程，请检查网络后重试。";
            retry.Visible = notice.Visible = true;
            CenterMessage();
            retry.Focus();
        }

        private async void Initialize(object sender, EventArgs e) {
            try {
                CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Launcher.BaseFolder, "WebView2"));
                var env = await CoreWebView2Environment.CreateAsync(null, profile, null);
                if (IsDisposed) return;
                await view.EnsureCoreWebView2Async(env);
                if (IsDisposed) return;
                web = view.CoreWebView2;
                web.Settings.UserAgent += " TripscapeDesktop/1.0";
                web.Settings.AreDevToolsEnabled = false;
                web.Settings.IsBuiltInErrorPageEnabled = false;
                web.Settings.AreDefaultContextMenusEnabled = false;
                web.Settings.AreHostObjectsAllowed = false;
                web.Settings.IsWebMessageEnabled = false;
                web.Settings.IsStatusBarEnabled = false;
                web.Settings.IsGeneralAutofillEnabled = false;
                web.Settings.IsPasswordAutosaveEnabled = false;
                view.AllowExternalDrop = false;

                web.PermissionRequested += (s, a) => a.State = CoreWebView2PermissionState.Deny;
                web.LaunchingExternalUriScheme += (s, a) => a.Cancel = true;
                web.NavigationStarting += (s, a) => {
                    Uri uri;
                    if (Uri.TryCreate(a.Uri, UriKind.Absolute, out uri) && IsLocal(uri)) {
                        activeNavigation = a.NavigationId;
                        lastPage = uri.AbsoluteUri;
                        retry.Visible = false;
                        message.Text = "正在打开此程…";
                        CenterMessage();
                        return;
                    }
                    a.Cancel = true;
                    if (a.IsUserInitiated && !a.IsRedirected && uri != null)
                        BeginInvoke(new Action(() => External(uri)));
                };
                web.NewWindowRequested += (s, a) => {
                    a.Handled = true;
                    Uri uri;
                    if (!a.IsUserInitiated || !Uri.TryCreate(a.Uri, UriKind.Absolute, out uri)) return;
                    BeginInvoke(new Action(() => External(uri)));
                };
                web.NavigationCompleted += (s, a) => {
                    if (IsDisposed || activeNavigation != a.NavigationId) return;
                    if (!a.IsSuccess || a.HttpStatusCode >= 400) { ShowFailure(); return; }
                    notice.Visible = false;
                    view.Focus();
                };
                web.HistoryChanged += (s, a) => {
                    back.Enabled = web.CanGoBack;
                    next.Enabled = web.CanGoForward;
                };
                web.ContainsFullScreenElementChanged += (s, a) => SetFullScreen(web.ContainsFullScreenElement);
                web.DocumentTitleChanged += (s, a) => {
                    if (!String.IsNullOrWhiteSpace(web.DocumentTitle)) Text = web.DocumentTitle;
                };
                view.KeyDown += (s, a) => {
                    if (!a.Alt || a.Control || a.Shift) return;
                    if (a.KeyCode == Keys.Left && web.CanGoBack) {
                        a.SuppressKeyPress = true;
                        web.GoBack();
                    } else if (a.KeyCode == Keys.Right && web.CanGoForward) {
                        a.SuppressKeyPress = true;
                        web.GoForward();
                    }
                };
                refresh.Enabled = true;
                web.Navigate(Launcher.Entry);
                view.Focus();
            } catch (Exception error) {
                if (IsDisposed) return;
                Launcher.Fallback(error);
                Close();
            }
        }

        private static bool IsLocal(Uri uri) {
            return uri.Scheme == Uri.UriSchemeHttps && uri.Host == Host && uri.IsDefaultPort && uri.UserInfo.Length == 0;
        }

        private void External(Uri uri) {
            if ((uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp) ||
                String.IsNullOrEmpty(uri.Host) || uri.UserInfo.Length > 0) return;
            try {
                Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
            } catch (Exception) {
                BeginInvoke(new Action(() => MessageBox.Show(this, "暂时无法打开链接，请检查默认浏览器设置。", Launcher.Title)));
            }
        }

        private void SetFullScreen(bool enabled) {
            if (enabled == inFullScreen) return;
            inFullScreen = enabled;
            toolbar.Visible = !enabled;
            if (enabled) {
                normalBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                previousState = WindowState;
                var monitor = Screen.FromControl(this);
                WindowState = FormWindowState.Normal;
                FormBorderStyle = FormBorderStyle.None;
                Bounds = monitor.Bounds;
            } else {
                FormBorderStyle = FormBorderStyle.Sizable;
                Bounds = normalBounds;
                WindowState = previousState;
            }
        }
    }
}
