using System;
using File = System.IO.File;
using Path = System.IO.Path;
using Directory = System.IO.Directory;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;
using cAlgo.API;

namespace cAlgo.Robots
{
    [Robot(TimeZone = TimeZones.UTC, AccessRights = AccessRights.None)]
    public class MacroDeskRecorder : Robot
    {
        private byte[] before;
        private DateTime beforeAt;
        private string Folder => Path.Combine(Account.IsLive ? "live" : "demo", Account.Number.ToString());
        private string Prefix(int id) => Path.Combine(Folder, "position-" + id);
        private static string Utc(DateTime time) => DateTime.SpecifyKind(time, DateTimeKind.Utc).ToString("O");

        protected override void OnStart()
        {
            if (TimeFrame != cAlgo.API.TimeFrame.Hour4)
            {
                Print("Start the recorder on the instrument's H4 chart before entry.");
                Stop();
                return;
            }
            Directory.CreateDirectory(Folder);
            var capture = new Button { Text = "Capture pre-entry plan", VerticalAlignment = VerticalAlignment.Top, HorizontalAlignment = HorizontalAlignment.Right };
            capture.Click += _ =>
            {
                before = Chart.IsVisible ? Chart.TakeChartshot() : null;
                beforeAt = Server.Time;
                Print(before == null ? "Pre-entry chart unavailable." : "Plan captured for the next entry within four hours.");
            };
            Chart.AddControl(capture);
            Positions.Opened += Opened;
            Positions.Closed += Closed;
            Print("Recorder active for {0}. Files: {1}", SymbolName, Path.GetFullPath(Folder));
        }

        private void Shot(string path)
        {
            try
            {
                if (!Chart.IsVisible) return;
                var bytes = Chart.TakeChartshot();
                if (bytes != null) File.WriteAllBytes(path, bytes);
            }
            catch (Exception ex) { Print("Chartshot unavailable: {0}", ex.Message); }
        }

        private void Opened(PositionOpenedEventArgs args)
        {
            var p = args.Position;
            if (p.SymbolName != SymbolName) return;
            // Only include candles known to have closed by the fill.
            var bars = Enumerable.Range(0, Math.Max(0, Bars.Count - 1))
                .Where(i => Bars.OpenTimes[i + 1] <= p.EntryTime).TakeLast(200)
                .Select(i => new[] { Bars.OpenTimes[i].Subtract(new DateTime(1970, 1, 1)).TotalMilliseconds,
                    Bars.OpenPrices[i], Bars.HighPrices[i], Bars.LowPrices[i], Bars.ClosePrices[i] }).ToArray();
            var record = new { format = "macro-desk/1", symbol = SymbolName, side = p.TradeType.ToString(),
                id = p.Id.ToString(), entryTime = Utc(p.EntryTime), entry = p.EntryPrice,
                stop = p.StopLoss, target = p.TakeProfit, currency = Account.Asset.Name, period = "4H", bars };
            var file = Prefix(p.Id);
            File.WriteAllText(file + ".json", JsonSerializer.Serialize(record));
            if (before != null && beforeAt <= p.EntryTime && p.EntryTime - beforeAt <= TimeSpan.FromHours(4))
                File.WriteAllBytes(file + "-before.png", before);
            before = null;
            Shot(file + "-entry.png");
        }

        private void Closed(PositionClosedEventArgs args)
        {
            var p = args.Position;
            var file = Prefix(p.Id);
            if (p.SymbolName != SymbolName || !File.Exists(file + ".json")) return;
            Shot(file + "-exit.png");
            var deals = History.FindByPositionId(p.Id);
            if (!deals.Any()) { Print("No closing fills yet. Enter the exit manually."); return; }
            var record = JsonNode.Parse(File.ReadAllText(file + ".json"));
            record["exitTime"] = Utc(deals.Max(d => d.ClosingTime));
            record["exit"] = deals.Sum(d => d.ClosingPrice * d.VolumeInUnits) / deals.Sum(d => d.VolumeInUnits);
            record["net"] = deals.Sum(d => d.NetProfit);
            File.WriteAllText(file + ".tmp", record.ToJsonString());
            File.Move(file + ".tmp", file + ".json", true);
        }
    }
}
