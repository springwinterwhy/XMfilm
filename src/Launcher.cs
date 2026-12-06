using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;
using System.Globalization;
using System.Text;
using System.Reflection;
[assembly: AssemblyTitle("XMfilm")]
[assembly: AssemblyProduct("XMfilm")]
[assembly: AssemblyVersion("0.1.0.0")]
class XMfilm : Form {
    static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"XMfilm");
    string project;
    Label current, status;
    FlowLayoutPanel buttons;
    ComboBox role;
    NumericUpDown at;
    static string Q(string s) { return "\"" + System.Text.RegularExpressions.Regex.Replace(s, @"(\\+)$", "$1$1") + "\""; }
    public XMfilm(string[] args) {
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath); Text="XMfilm · 剪辑工作台"; Font=new Font("Microsoft YaHei UI",10); AutoScaleMode=AutoScaleMode.Dpi;
        BackColor=Color.FromArgb(23,28,34); ForeColor=Color.WhiteSmoke;
        ClientSize=new Size(625,390); MinimumSize=new Size(640,435); StartPosition=FormStartPosition.CenterScreen;
        var main=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(24),ColumnCount=1,RowCount=6};
        Controls.Add(main);
        var head=new Label{Text="XMfilm",Font=new Font("Segoe UI",26,FontStyle.Bold),ForeColor=Color.FromArgb(128,221,203),AutoSize=true};
        var brand=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,Margin=Padding.Empty};
        var logo=new PictureBox{Size=new Size(48,48),SizeMode=PictureBoxSizeMode.Zoom,Margin=new Padding(0,1,10,0),AccessibleName="XMfilm Logo"};
        using(var stream=typeof(XMfilm).Assembly.GetManifestResourceStream("XMfilm.Logo.png"))
        using(var original=Image.FromStream(stream))logo.Image=new Bitmap(original);
        logo.Disposed+=(sender,e)=>logo.Image.Dispose();
        brand.Controls.Add(logo);brand.Controls.Add(head);main.Controls.Add(brand);
        current=new Label{Dock=DockStyle.Fill,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft}; main.Controls.Add(current);
        buttons=new FlowLayoutPanel{Dock=DockStyle.Fill};main.Controls.Add(buttons);
        Add("打开工程",Choose);Add("新建工程",()=>NewProject(false));Add("体验示例",()=>NewProject(true));Add("进入剪辑器",Open);
        Add("导出 MP4",Export);
        var sound=new FlowLayoutPanel{Dock=DockStyle.Fill};main.Controls.Add(sound);
        sound.Controls.Add(new Label{Text="声轨",AutoSize=true,Margin=new Padding(3,8,3,0)});
        role=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=85};role.Items.AddRange(new object[]{"BGM","音效","配音"});role.SelectedIndex=0;sound.Controls.Add(role);
        sound.Controls.Add(new Label{Text="起点（秒）",AutoSize=true,Margin=new Padding(12,8,3,0)});
        at=new NumericUpDown{Minimum=0,Maximum=86400,DecimalPlaces=2,Increment=0.1m,Width=85};sound.Controls.Add(at);
        var audioButtons=new FlowLayoutPanel{Dock=DockStyle.Fill};main.Controls.Add(audioButtons);
        audioButtons.Controls.Add(ButtonFor("导入声音到工程",Audio));
        status=new Label{Dock=DockStyle.Fill,ForeColor=Color.LightGray,AutoEllipsis=true,Text="选择工程后即可剪辑，或从示例开始。"};main.Controls.Add(status);
        foreach(int px in new[]{56,42,88,42,48}) main.RowStyles.Add(new RowStyle(SizeType.Absolute,px));main.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        Directory.CreateDirectory(Home);
        if(!File.Exists(Path.Combine(Root,"project","film.html")))using(var key=Registry.CurrentUser.CreateSubKey(@"Software\XMfilm"))key.SetValue("InstallDir",Root.TrimEnd(Path.DirectorySeparatorChar));
        if(args.Length==0 && File.Exists(Path.Combine(Root,"project","film.html")))args=new[]{Path.Combine(Root,"project")};
        string recent=Path.Combine(Home,"recent.txt");
        if(File.Exists(recent))SetProject(File.ReadAllText(recent));
        if(args.Length>0)SetProject(File.Exists(args[0])?Path.GetDirectoryName(Path.GetFullPath(args[0])):args[0]);
        current.Text=project??"尚未选择工程";
        if(args.Length>0 && project!=null)Shown+=async(s,e)=>await Guard(Open);
    }
    async Task Guard(Func<Task> run){
        if(!Enabled)return;Enabled=false;UseWaitCursor=true;
        try{await run();}catch(Exception e){status.Text="操作未完成";MessageBox.Show(this,e.Message,"XMfilm",MessageBoxButtons.OK,MessageBoxIcon.Information);}
        finally{UseWaitCursor=false; Enabled=true;}
    }
    Button ButtonFor(string label,Func<Task> action){
        var b=new Button{Text=label,AutoSize=true,Height=32,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(41,53,61),Padding=new Padding(5,1,5,1)};b.FlatAppearance.BorderColor=Color.SlateGray;
        b.Click+=async(s,e)=>await Guard(action);return b;
    }
    void Add(string s,Func<Task> a){buttons.Controls.Add(ButtonFor(s,a));}
    void SetProject(string dir){
        if(!String.IsNullOrWhiteSpace(dir)&&File.Exists(Path.Combine(dir,"film.html"))){
            project=Path.GetFullPath(dir);current.Text=project;File.WriteAllText(Path.Combine(Home,"recent.txt"),project);
        }
    }
    void Need(){if(project==null)throw new Exception("请先打开或新建工程。");}
    static async Task<string> Run(params string[] args){
        var info=new ProcessStartInfo(Path.Combine(Root,"runtime","node.exe"),String.Join(" ",new[]{Path.Combine(Root,"src","bridge.mjs")}.Concat(args).Select(Q))){
            UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,WorkingDirectory=Root};
        using(var p=Process.Start(info)){var output=p.StandardOutput.ReadToEndAsync();var error=p.StandardError.ReadToEndAsync();await Task.WhenAll(output,error);await Task.Run(()=>p.WaitForExit());if(p.ExitCode!=0)throw new Exception(error.Result.Trim());return output.Result.Trim();}
    }
    async Task Choose(){
        using(var d=new OpenFileDialog{Title="选择 OpenFilm 或 XMfilm 工程的 film.html",Filter="剪辑工程 (film.html)|film.html",FileName="film.html"}){
            if(d.ShowDialog(this)!=DialogResult.OK)return;SetProject(Path.GetDirectoryName(d.FileName));await Open();
        }
    }
    async Task NewProject(bool sample){
        using(var d=new SaveFileDialog{Title="为新工程文件夹命名",Filter="工程文件夹|*.*",AddExtension=false,FileName=sample?"XMfilm 示例":"我的影片"}){
            if(d.ShowDialog(this)!=DialogResult.OK)return;await Run(sample?"sample":"create",d.FileName);SetProject(d.FileName);await Open();
        }
    }
    async Task Open(){Need();status.Text="正在打开剪辑器。首次使用会下载并校验渲染组件，请稍候。";string url=await Run("studio",project);
        var uri=new Uri(url);if(!uri.IsLoopback||uri.Scheme!="http")throw new Exception("剪辑器地址无效");
        Process.Start(new ProcessStartInfo(uri.AbsoluteUri){UseShellExecute=true});status.Text="剪辑器已在浏览器中打开";}
    async Task Audio(){Need();using(var d=new OpenFileDialog{Title="选择本地音频文件",Filter="声音文件|*.wav;*.mp3;*.aac;*.flac;*.m4a;*.ogg;*.opus;*.aif;*.aiff"}){
        if(d.ShowDialog(this)!=DialogResult.OK)return;await Run("import-audio",project,d.FileName,at.Value.ToString(CultureInfo.InvariantCulture),new[]{"bgm","sfx","voice"}[role.SelectedIndex]);status.Text="声音已加入独立音轨。进入剪辑器可调整位置和音量。";}}
    async Task Export(){Need();using(var d=new SaveFileDialog{Title="导出成片",Filter="MP4 视频|*.mp4",FileName=new DirectoryInfo(project).Name+".mp4"}){
        if(d.ShowDialog(this)!=DialogResult.OK)return;status.Text="正在导出成片…";await Run("render",project,d.FileName);status.Text="已导出 "+d.FileName;}}
    [STAThread]static void Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new XMfilm(args));}
}
