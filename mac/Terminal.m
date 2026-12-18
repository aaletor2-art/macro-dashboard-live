#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

static NSString *const Host = @"macro-dashboard-live.vercel.app";
@interface Terminal : NSObject <NSApplicationDelegate,WKNavigationDelegate,WKUIDelegate,WKDownloadDelegate>
@property(nonatomic,strong) NSWindow *window;
@property(nonatomic,strong) WKWebView *web;
@end
@implementation Terminal
- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,1180,800) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"Macro Desk Terminal";
    self.window.minSize = NSMakeSize(520,400);
    self.web = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:[WKWebViewConfiguration new]];
    self.web.navigationDelegate=self; self.web.UIDelegate=self;
    self.window.contentView=self.web;
    NSMenu *bar=[NSMenu new];
    for (NSString *name in @[@"Terminal",@"Edit",@"View"]) {
        NSMenuItem *group=[bar addItemWithTitle:name action:nil keyEquivalent:@""];
        NSMenu *menu=[[NSMenu alloc] initWithTitle:name]; group.submenu=menu;
        NSArray *items=[name isEqual:@"Terminal"] ? @[@[@"Quit Terminal",@"terminate:",@"q"]] : [name isEqual:@"Edit"] ? @[@[@"Undo",@"undo:",@"z"],@[@"Cut",@"cut:",@"x"],@[@"Copy",@"copy:",@"c"],@[@"Paste",@"paste:",@"v"],@[@"Select All",@"selectAll:",@"a"]] : @[@[@"Reload",@"reload:",@"r"],@[@"Back",@"goBack:",@"["]];
        for (NSArray *i in items) [menu addItemWithTitle:i[0] action:NSSelectorFromString(i[1]) keyEquivalent:i[2]];
    }
    NSApp.mainMenu=bar;
    [self.window center]; [self.window makeKeyAndOrderFront:nil]; [NSApp activateIgnoringOtherApps:YES];
    [self.web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://macro-dashboard-live.vercel.app/trading-plan"]]];
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))done {
    NSURL *url=action.request.URL;
    BOOL internal=[url.scheme isEqual:@"https"] && [url.host isEqual:Host];
    BOOL ownBlob=[url.absoluteString hasPrefix:@"blob:https://macro-dashboard-live.vercel.app/"];
    if (action.shouldPerformDownload && (internal || ownBlob)) { done(WKNavigationActionPolicyDownload); return; }
    if (internal) { if (!action.targetFrame) { done(WKNavigationActionPolicyCancel); [view loadRequest:action.request]; } else done(WKNavigationActionPolicyAllow); return; }
    if ([url.scheme isEqual:@"https"] && action.navigationType==WKNavigationTypeLinkActivated) [NSWorkspace.sharedWorkspace openURL:url];
    done(WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)web navigationAction:(WKNavigationAction *)action didBecomeDownload:(WKDownload *)download { download.delegate=self; }
- (void)download:(WKDownload *)download decideDestinationUsingResponse:(NSURLResponse *)response suggestedFilename:(NSString *)name completionHandler:(void (^)(NSURL *))done {
    NSSavePanel *panel=[NSSavePanel savePanel]; panel.nameFieldStringValue=name.lastPathComponent;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){done(result==NSModalResponseOK?panel.URL:nil);}];
}
- (void)webView:(WKWebView *)web runOpenPanelWithParameters:(WKOpenPanelParameters *)params initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))done {
    NSOpenPanel *p=[NSOpenPanel openPanel]; p.allowsMultipleSelection=params.allowsMultipleSelection;
    [p beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse r){done(r==NSModalResponseOK?p.URLs:nil);}];
}
- (void)webView:(WKWebView *)web runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))done {
    NSAlert *alert=[NSAlert new]; alert.messageText=message; [alert addButtonWithTitle:@"Continue"]; [alert addButtonWithTitle:@"Cancel"];
    [alert beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse r){done(r==NSAlertFirstButtonReturn);}];
}
- (void)webView:(WKWebView *)web printFrame:(WKFrameInfo *)frame { [[web printOperationWithPrintInfo:NSPrintInfo.sharedPrintInfo] runOperation]; }
- (void)webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    if(error.code==NSURLErrorCancelled)return;
    NSAlert *alert=[NSAlert alertWithError:error]; [alert addButtonWithTitle:@"Retry"];
    [alert beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse r){if(r==NSAlertFirstButtonReturn)[web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://macro-dashboard-live.vercel.app/trading-plan"]]];}];
}
@end
int main(void) { @autoreleasepool { NSApplication *app=NSApplication.sharedApplication; Terminal *delegate=[Terminal new]; app.delegate=delegate; [app setActivationPolicy:NSApplicationActivationPolicyRegular]; [app run]; (void)delegate.window; } return 0; }
