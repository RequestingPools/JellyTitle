using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
namespace Jellyfin.Plugin.AISubtitles;
public sealed class EmptyConfiguration : BasePluginConfiguration { }
public sealed class Plugin : BasePlugin<EmptyConfiguration>
{
    public Plugin(IApplicationPaths paths, IXmlSerializer serializer) : base(paths, serializer) { }
    public override string Name => "AI Subtitles";
    public override Guid Id => Guid.Parse("b4e38a8a-3f8e-4ad2-9c41-5128c5bd7091");
}
