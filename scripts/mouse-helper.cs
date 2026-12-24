using System; using System.Runtime.InteropServices; using System.Threading;
class P {
  [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int v);
  [StructLayout(LayoutKind.Sequential)] struct POINT { public int X; public int Y; }
  static void Main() {
    while (true) {
      POINT p; GetCursorPos(out p);
      int l = (GetAsyncKeyState(1) & 0x8000) != 0 ? 1 : 0;
      int r = (GetAsyncKeyState(2) & 0x8000) != 0 ? 1 : 0;
      Console.WriteLine(p.X + " " + p.Y + " " + l + " " + r);
      Thread.Sleep(16);
    }
  }
}
