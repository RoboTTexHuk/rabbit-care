import 'dart:async';
import 'dart:convert';
import 'dart:io' show Platform, HttpHeaders, HttpClient;
import 'dart:math';
import 'package:appsflyer_sdk/appsflyer_sdk.dart' as af_core;
import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:http/http.dart' as http;
import 'package:package_info_plus/package_info_plus.dart';
import 'package:timezone/data/latest.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz_zone;

// ============================================================================
// Константы (кроличьи)
// ============================================================================
const String kBurrowStatEndpoint = "https://api.gardencare.cfd/stat";

// ============================================================================
// Утилиты логирования
// ============================================================================
void bunnyLogI(Object msg) => debugPrint("[I] $msg");
void bunnyLogW(Object msg) => debugPrint("[W] $msg");
void bunnyLogE(Object msg) => debugPrint("[E] $msg");

// ============================================================================
// Сеть (кроличья)
// ============================================================================
class BunnyNet {
  Future<void> postJson(String url, Map<String, dynamic> data) async {
    try {
      final res = await http.post(
        Uri.parse(url),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode(data),
      );
      bunnyLogI("POST $url => ${res.statusCode}");
    } catch (e) {
      bunnyLogE("postJson error: $e");
    }
  }
}

// ============================================================================
// Профиль устройства (кроличий)
// ============================================================================
class BunnyDevice {
  String? rabbitId;
  String? warrenId = "solo-bunny";
  String? platform;
  String? osBuild;
  String? appVersion;
  String? language;
  String? timezone;
  bool pushAllowed = true; // заглушка

  Future<void> groom() async {
    final info = DeviceInfoPlugin();
    if (Platform.isAndroid) {
      final a = await info.androidInfo;
      rabbitId = a.id;
      platform = "android";
      osBuild = a.version.release;
    } else if (Platform.isIOS) {
      final i = await info.iosInfo;
      rabbitId = i.identifierForVendor;
      platform = "ios";
      osBuild = i.systemVersion;
    }
    final pkg = await PackageInfo.fromPlatform();
    appVersion = pkg.version;
    language = WidgetsBinding.instance.platformDispatcher.locale.languageCode;
    timezone = tz_zone.local.name;
    warrenId = "warren-${DateTime.now().millisecondsSinceEpoch}";
  }

  Map<String, dynamic> toMap({String? carrot}) => {
    "fcm_token": carrot ?? 'missing_carrot',
    "device_id": rabbitId ?? 'missing_rabbit',
    "app_name": "rabbitcare",
    "instance_id": warrenId ?? 'missing_warren',
    "platform": platform ?? 'missing_platform',
    "os_version": osBuild ?? 'missing_os',
    "app_version": appVersion ?? 'missing_app',
    "language": language ?? 'en',
    "timezone": timezone ?? 'UTC',
    "push_enabled": pushAllowed,
  };
}

// ============================================================================
// AppsFlyer (кроличий советник)
// ============================================================================
class BunnyAdvisor with ChangeNotifier {
  af_core.AppsFlyerOptions? _opts;
  af_core.AppsflyerSdk? _sdk;

  String burrowId = "";
  String fluff = "";

  void hop(VoidCallback markDirty) {
    final cfg = af_core.AppsFlyerOptions(
      afDevKey: "qsBLmy7dAXDQhowM8V3ca4",
      appId: "6754763897",
      showDebug: true,
      timeToWaitForATTUserAuthorization: 0,
    );
    _opts = cfg;
    _sdk = af_core.AppsflyerSdk(cfg);

    _sdk?.initSdk(
      registerConversionDataCallback: true,
      registerOnAppOpenAttributionCallback: true,
      registerOnDeepLinkingCallback: true,
    );
    _sdk?.startSDK(
      onSuccess: () => bunnyLogI("BunnyAdvisor hopped in"),
      onError: (int c, String m) => bunnyLogE("BunnyAdvisor error $c: $m"),
    );
    _sdk?.onInstallConversionData((data) {
      fluff = data.toString();
      markDirty();
      notifyListeners();
    });
    _sdk?.getAppsFlyerUID().then((v) {
      burrowId = v.toString();
      markDirty();
      notifyListeners();
    });
  }
}

// ============================================================================
// Bunny Cargo и портовый рабочий (без BLoC/Provider)
// ============================================================================
class BunnyCargoModel {
  final BunnyDevice device;
  final BunnyAdvisor advisor;
  BunnyCargoModel({required this.device, required this.advisor});

  Map<String, dynamic> devicePayload(String? carrot) => device.toMap(carrot: carrot);

  Map<String, dynamic> afPayload(String? carrot) => {
    "content": {
      "af_data": advisor.fluff,
      "af_id": advisor.burrowId,
      "fb_app_name": "rabbitcare",
      "app_name": "rabbitcare",
      "deep": null,
      "bundle_identifier": "com.golag.rabbitcos",
      "app_version": "1.0.0",
      "apple_id": "6754763897",
      "fcm_token": carrot ?? "no_carrot",
      "device_id": device.rabbitId ?? "no_rabbit",
      "instance_id": device.warrenId ?? "no_warren",
      "platform": device.platform ?? "no_platform",
      "os_version": device.osBuild ?? "no_os",
      "app_version": device.appVersion ?? "no_app",
      "language": device.language ?? "en",
      "timezone": device.timezone ?? "UTC",
      "push_enabled": device.pushAllowed,
      "useruid": advisor.burrowId,
    },
  };
}

class BunnyPorter {
  final BunnyCargoModel model;
  final InAppWebViewController Function() pickWeb;

  String? _lastUrl;
  int _lastMs = 0;
  static const int _throttleMs = 2000;

  BunnyPorter({required this.model, required this.pickWeb});

  Future<void> stashDeviceToLocalStorage(String? carrot) async {
    final m = model.devicePayload(carrot);
    await pickWeb().evaluateJavascript(source: '''
try { localStorage.setItem('app_data', JSON.stringify(${jsonEncode(m)})); } catch (_) {}
''');
  }

  Future<void> sprinkleAFRaw(String? carrot, {String? currentUrl}) async {
    final now = DateTime.now().millisecondsSinceEpoch;

    if (now - _lastMs < _throttleMs) {
      bunnyLogW("sprinkleAFRaw throttled (time)");
      return;
    }
    if (currentUrl != null && _lastUrl == currentUrl) {
      bunnyLogW("sprinkleAFRaw skipped (same url)");
      return;
    }

    final payload = model.afPayload(carrot);
    final jsonString = jsonEncode(payload);
    bunnyLogI("sprinkleAFRaw: $jsonString");

    await pickWeb().evaluateJavascript(source: "try { sendRawData(${jsonEncode(jsonString)}); } catch(_) {}");

    _lastMs = now;
    if (currentUrl != null) _lastUrl = currentUrl;
  }
}

// ============================================================================
// Кэш “морковки” без сторонних хранилищ
// ============================================================================
class BunnyCarrotStore {
  String? _carrot;

  String? get carrot => _carrot;

  Future<void> initOrGrow() async {
    _carrot ??= "carrot-${DateTime.now().millisecondsSinceEpoch}";
  }

  void setCarrot(String s) {
    if (s.isEmpty) return;
    _carrot = s;
  }
}

// ============================================================================
// Статистика (кроличья)
// ============================================================================
Future<String> bunnyFinalUrl(String startUrl, {int maxHops = 10}) async {
  final client = HttpClient();

  try {
    var current = Uri.parse(startUrl);
    for (int i = 0; i < maxHops; i++) {
      final req = await client.getUrl(current);
      req.followRedirects = false;
      final res = await req.close();
      if (res.isRedirect) {
        final loc = res.headers.value(HttpHeaders.locationHeader);
        if (loc == null || loc.isEmpty) break;
        final next = Uri.parse(loc);
        current = next.hasScheme ? next : current.resolveUri(next);
        continue;
      }
      return current.toString();
    }
    return current.toString();
  } catch (e) {
    debugPrint("bunnyFinalUrl error: $e");
    return startUrl;
  } finally {
    client.close(force: true);
  }
}

Future<void> postBunnyStat({
  required String event,
  required int timeStart,
  required String url,
  required int timeFinish,
  required String appCarrot,
  int? firstPageLoadTs,
}) async {
  try {
    final finalUrl = await bunnyFinalUrl(url);
    final payload = {
      "event": event,
      "timestart": timeStart,
      "timefinsh": timeFinish,
      "url": finalUrl,
      "appleID": "6754763897",
      "open_count": "$appCarrot/$timeStart",
    };

    debugPrint("bunnystat $payload");
    final res = await http.post(
      Uri.parse("$kBurrowStatEndpoint/$appCarrot"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode(payload),
    );
    debugPrint("postBunnyStat status=${res.statusCode} body=${res.body}");
  } catch (e) {
    debugPrint("postBunnyStat error: $e");
  }
}

// ============================================================================
// Лоадер: Морковка, вращающаяся по часовой стрелке
// ============================================================================
class CarrotSpinLoader extends StatefulWidget {
  const CarrotSpinLoader({Key? key}) : super(key: key);

  @override
  State<CarrotSpinLoader> createState() => _CarrotSpinLoaderState();
}

class _CarrotSpinLoaderState extends State<CarrotSpinLoader> with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final Animation<double> _angle;

  @override
  void initState() {
    super.initState();
    // Бесконечное вращение по часовой стрелке
    _ctrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))..repeat();
    _angle = Tween<double>(begin: 0.0, end: 6.283185307179586) // 2π
        .animate(CurvedAnimation(parent: _ctrl, curve: Curves.linear));
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: Center(
        child: AnimatedBuilder(
          animation: _angle,
          builder: (context, _) {
            return Transform.rotate(
              angle: _angle.value,
              child: CustomPaint(
                size: const Size(120, 120),
                painter: _CarrotPainter(),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _CarrotPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final carrotPaint = Paint()..color = const Color(0xFFFF7A00); // ярко-оранжевая морковь
    final stroke = Paint()
      ..color = const Color(0xFFDB6400)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;

    final greenPaint = Paint()..color = const Color(0xFF2ECC71); // ботва

    final cx = size.width / 2;
    final cy = size.height / 2;

    // Морковь — треугольный конус с мягкими углами
    final bodyPath = Path();
    final bodyHeight = size.height * 0.62;
    final bodyWidth = size.width * 0.36;

    final top = Offset(cx, cy - bodyHeight * 0.55);
    final left = Offset(cx - bodyWidth * 0.65, cy + bodyHeight * 0.35);
    final right = Offset(cx + bodyWidth * 0.65, cy + bodyHeight * 0.35);

    bodyPath.moveTo(top.dx, top.dy);
    bodyPath.quadraticBezierTo(cx - bodyWidth, cy, left.dx, left.dy);
    bodyPath.lineTo(right.dx, right.dy);
    bodyPath.quadraticBezierTo(cx + bodyWidth, cy, top.dx, top.dy);
    bodyPath.close();

    canvas.drawPath(bodyPath, carrotPaint);
    canvas.drawPath(bodyPath, stroke);

    // Поперечные “волны” на морковке
    final ridges = Paint()
      ..color = const Color(0xFFFFA04D)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    for (int i = 1; i <= 4; i++) {
      final t = i / 5;
      final y = top.dy + (cy + bodyHeight * 0.28 - top.dy) * t;
      final xSpan = bodyWidth * (1 - t * 0.8);
      final p = Path()
        ..moveTo(cx - xSpan, y)
        ..quadraticBezierTo(cx, y + 2, cx + xSpan, y);
      canvas.drawPath(p, ridges);
    }

    // Ботва — три листика
    final leafLen = size.height * 0.18;
    final leafW = size.width * 0.08;

    Path leaf(double dirAngle, double spread) {
      final angle = -1.4 + dirAngle; // ориентируем вверх от вершины морковки
      final tip = Offset(top.dx + leafLen * spread * 0.15, top.dy - leafLen * 0.1);
      final end = Offset(
        tip.dx + leafLen * spread * 0.8 * cos(angle),
        tip.dy + leafLen * 1.0 * sin(angle),
      );
      final ctrl1 = Offset(
        tip.dx + leafW * cos(angle - 1.2),
        tip.dy + leafW * sin(angle - 1.2),
      );
      final ctrl2 = Offset(
        end.dx + leafW * cos(angle + 1.2),
        end.dy + leafW * sin(angle + 1.2),
      );
      final p = Path()
        ..moveTo(tip.dx, tip.dy)
        ..cubicTo(ctrl1.dx, ctrl1.dy, ctrl2.dx, ctrl2.dy, end.dx, end.dy)
        ..quadraticBezierTo(
            (ctrl2.dx + ctrl1.dx) / 2, (ctrl2.dy + ctrl1.dy) / 2, tip.dx, tip.dy)
        ..close();
      return p;
    }

    canvas.drawPath(leaf(-0.2, -0.6), greenPaint);
    canvas.drawPath(leaf(0.0, 0.0), greenPaint);
    canvas.drawPath(leaf(0.25, 0.6), greenPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// ============================================================================
// Внешние URL: через платформенный канал (вместо url_launcher)
// ============================================================================
class BunnyExternalOpener {
  static const _channel = MethodChannel('com.example.egg/external');

  static Future<bool> open(Uri uri) async {
    try {
      final ok = await _channel.invokeMethod<bool>('openExternalUri', {'uri': uri.toString()});
      return ok ?? false;
    } catch (e) {
      bunnyLogE("open external failed: $e");
      return false;
    }
  }
}

// ============================================================================
// Главный WebView — BunnyHarbor
// ============================================================================
class BunnyHarbor extends StatefulWidget {
  final String? carrot;
  const BunnyHarbor({super.key, required this.carrot});

  @override
  State<BunnyHarbor> createState() => _BunnyHarborState();
}

class _BunnyHarborState extends State<BunnyHarbor> with WidgetsBindingObserver {
  late InAppWebViewController _web;
  bool _busy = false;
  final String _home = "https://myapp.rabb-care.my/";
  final BunnyDevice _device = BunnyDevice();
  final BunnyAdvisor _advisor = BunnyAdvisor();

  DateTime? _sleepAt;
  bool _veil = false;
  bool _cover = true;

  bool _sentOnce = false; // без кэша — одноразовая метка в рантайме
  int? _firstPageTs;

  BunnyPorter? _porter;
  BunnyCargoModel? _cargo;

  String _currentUrl = "";
  var _loadStartTs = 0;

  final Map<String, bool> _afPushedForUrl = {};
  final Set<String> _schemes = {
    'tg', 'telegram',
    'whatsapp',
    'viber',
    'skype',
    'fb-messenger',
    'sgnl',
    'tel',
    'mailto',
    'bnl',
  };

  final Set<String> _externalHosts = {
    't.me', 'telegram.me', 'telegram.dog',
    'wa.me', 'api.whatsapp.com', 'chat.whatsapp.com',
    'm.me',
    'signal.me',
    'bnl.com', 'www.bnl.com',
  };

  final BunnyCarrotStore _carrotStore = BunnyCarrotStore();
  bool _bootAfSentOnce = false;
  bool _notificationHandlerBound = false;
  bool _handledServerResponse = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _firstPageTs = DateTime.now().millisecondsSinceEpoch;

    Future.delayed(const Duration(seconds: 2), () {
      if (!mounted) return;
      setState(() => _cover = false);
    });

    Future.delayed(const Duration(seconds: 7), () {
      if (!mounted) return;
      setState(() => _veil = true);
    });

    _boot();
  }

  Future<void> sendBunnyLoadedOnce({required String url, required int timestart}) async {
    if (_sentOnce) {
      debugPrint("Bunny Loaded already sent, skipping");
      return;
    }
    final now = DateTime.now().millisecondsSinceEpoch;
    await postBunnyStat(
      event: "Loaded",
      timeStart: timestart,
      timeFinish: now,
      url: url,
      appCarrot: _advisor.burrowId,
      firstPageLoadTs: _firstPageTs,
    );
    _sentOnce = true;
  }

  void _boot() async {
    _advisor.hop(() => setState(() {}));
    _bindNotificationTap();
    await _prepareDevice();
    print("");
    Future.delayed(const Duration(seconds: 6), () async {
      if (!_bootAfSentOnce) {
        _bootAfSentOnce = true;
        await _pushAF(currentUrl: _currentUrl.isEmpty ? _home : _currentUrl);
      }
      await _pushDevice();
    });
  }

  void _bindNotificationTap() {
    if (_notificationHandlerBound) return;
    _notificationHandlerBound = true;

    const ch = MethodChannel('com.example.egg/notification');
    ch.setMethodCallHandler((call) async {
      if (call.method == "onNotificationTap") {
        final Map<String, dynamic> payload = Map<String, dynamic>.from(call.arguments);
        final uri = payload["uri"]?.toString();
        if (uri != null && uri.isNotEmpty) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted) return;
            Navigator.pushAndRemoveUntil(
              context,
              MaterialPageRoute(builder: (context) => BunnyWatchtower(uri)),
                  (route) => false,
            );
          });
        }
      }
      return null;
    });
  }

  Future<void> _prepareDevice() async {
    try {
      await _device.groom();
      await _carrotStore.initOrGrow();
      _cargo = BunnyCargoModel(device: _device, advisor: _advisor);
      _porter = BunnyPorter(model: _cargo!, pickWeb: () => _web);
    } catch (e) {
      bunnyLogE("prepare-bunny-device fail: $e");
    }
  }

  Future<void> _pushDevice() async {
    bunnyLogI("CARROT ship ${widget.carrot}");
    if (!mounted) return;
    setState(() => _busy = true);
    try {
      final carrot = (widget.carrot != null && widget.carrot!.isNotEmpty)
          ? widget.carrot
          : _carrotStore.carrot;
      await _porter?.stashDeviceToLocalStorage(carrot);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pushAF({String? currentUrl}) async {
    final carrot = (widget.carrot != null && widget.carrot!.isNotEmpty)
        ? widget.carrot
        : _carrotStore.carrot;
    await _porter?.sprinkleAFRaw(carrot, currentUrl: currentUrl);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.paused) {
      _sleepAt = DateTime.now();
    }
    if (s == AppLifecycleState.resumed) {
      if (Platform.isIOS && _sleepAt != null) {
        final now = DateTime.now();
        final drift = now.difference(_sleepAt!);
        if (drift > const Duration(minutes: 25)) {
          _reboard();
        }
      }
      _sleepAt = null;
    }
  }

  void _reboard() {
    if (!mounted) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (context) => BunnyHarbor(carrot: widget.carrot)),
            (route) => false,
      );
    });
  }

  // ================== URL helpers (кроличьи) ==================
  bool _isBareEmail(Uri u) {
    final s = u.scheme;
    if (s.isNotEmpty) return false;
    final raw = u.toString();
    return raw.contains('@') && !raw.contains(' ');
  }

  Uri _toMailto(Uri u) {
    final full = u.toString();
    final parts = full.split('?');
    final email = parts.first;
    final qp = parts.length > 1 ? Uri.splitQueryString(parts[1]) : <String, String>{};
    return Uri(scheme: 'mailto', path: email, queryParameters: qp.isEmpty ? null : qp);
  }

  bool _isPlatformish(Uri u) {
    final s = u.scheme.toLowerCase();
    if (_schemes.contains(s)) return true;

    if (s == 'http' || s == 'https') {
      final h = u.host.toLowerCase();
      if (_externalHosts.contains(h)) return true;
      if (h.endsWith('t.me')) return true;
      if (h.endsWith('wa.me')) return true;
      if (h.endsWith('m.me')) return true;
      if (h.endsWith('signal.me')) return true;
    }
    return false;
  }

  Uri _httpize(Uri u) {
    final s = u.scheme.toLowerCase();

    if (s == 'tg' || s == 'telegram') {
      final qp = u.queryParameters;
      final domain = qp['domain'];
      if (domain != null && domain.isNotEmpty) {
        return Uri.https('t.me', '/$domain', {if (qp['start'] != null) 'start': qp['start']!});
      }
      final path = u.path.isNotEmpty ? u.path : '';
      return Uri.https('t.me', '/$path', u.queryParameters.isEmpty ? null : u.queryParameters);
    }

    if ((s == 'http' || s == 'https') && u.host.toLowerCase().endsWith('t.me')) {
      return u;
    }

    if (s == 'viber') return u;

    if (s == 'whatsapp') {
      final qp = u.queryParameters;
      final phone = qp['phone'];
      final text = qp['text'];
      if (phone != null && phone.isNotEmpty) {
        return Uri.https('wa.me', '/${_digits(phone)}', {if (text != null && text.isNotEmpty) 'text': text});
      }
      return Uri.https('wa.me', '/', {if (text != null && text.isNotEmpty) 'text': text});
    }

    if ((s == 'http' || s == 'https') &&
        (u.host.toLowerCase().endsWith('wa.me') || u.host.toLowerCase().endsWith('whatsapp.com'))) {
      return u;
    }

    if (s == 'skype') return u;

    if (s == 'fb-messenger') {
      final path = u.pathSegments.isNotEmpty ? u.pathSegments.join('/') : '';
      final qp = u.queryParameters;
      final id = qp['id'] ?? qp['user'] ?? path;
      if (id.isNotEmpty) {
        return Uri.https('m.me', '/$id', u.queryParameters.isEmpty ? null : u.queryParameters);
      }
      return Uri.https('m.me', '/', u.queryParameters.isEmpty ? null : u.queryParameters);
    }

    if (s == 'sgnl') {
      final qp = u.queryParameters;
      final ph = qp['phone'];
      final un = u.queryParameters['username'];
      if (ph != null && ph.isNotEmpty) return Uri.https('signal.me', '/#p/${_digits(ph)}');
      if (un != null && un.isNotEmpty) return Uri.https('signal.me', '/#u/$un');
      final path = u.pathSegments.join('/');
      if (path.isNotEmpty) return Uri.https('signal.me', '/$path', u.queryParameters.isEmpty ? null : u.queryParameters);
      return u;
    }

    if (s == 'tel') return Uri.parse('tel:${_digits(u.path)}');
    if (s == 'mailto') return u;

    if (s == 'bnl') {
      final newPath = u.path.isNotEmpty ? u.path : '';
      return Uri.https('bnl.com', '/$newPath', u.queryParameters.isEmpty ? null : u.queryParameters);
    }

    return u;
  }

  Future<bool> _openMailWeb(Uri mailto) async {
    return await BunnyExternalOpener.open(mailto);
  }

  Future<bool> _openExternal(Uri u) async {
    return await BunnyExternalOpener.open(u);
  }

  String _digits(String s) => s.replaceAll(RegExp(r'[^0-9+]'), '');

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: Stack(
          children: [
            if (_cover)
              const CarrotSpinLoader()
            else
              Container(
                color: Colors.white,
                child: Stack(
                  children: [
                    InAppWebView(
                      initialSettings: InAppWebViewSettings(
                        javaScriptEnabled: true,
                        disableDefaultErrorPage: true,
                        mediaPlaybackRequiresUserGesture: false,
                        allowsInlineMediaPlayback: true,
                        allowsPictureInPictureMediaPlayback: true,
                        useOnDownloadStart: true,
                        javaScriptCanOpenWindowsAutomatically: true,
                        useShouldOverrideUrlLoading: true,
                        supportMultipleWindows: true,
                        transparentBackground: false,
                      ),
                      initialUrlRequest: URLRequest(url: WebUri(_home)),
                      onWebViewCreated: (c) {
                        _web = c;

                        _cargo ??= BunnyCargoModel(device: _device, advisor: _advisor);
                        _porter ??= BunnyPorter(model: _cargo!, pickWeb: () => _web);

                        _web.addJavaScriptHandler(
                          handlerName: 'onServerResponse',
                          callback: (args) {
                            if (_handledServerResponse) {
                              if (args.isEmpty) return null;
                              try { return args.reduce((curr, next) => curr + next); } catch (_) { return args.first; }
                            }
                            try {
                              final saved = args.isNotEmpty &&
                                  args[0] is Map &&
                                  args[0]['savedata'].toString() == "false";

                              print("datasaved "+args[0]['savedata'].toString());
                              if (saved && !_handledServerResponse) {
                                _handledServerResponse = true;
                                Navigator.pushAndRemoveUntil(
                                  context,
                                  MaterialPageRoute(builder: (context) => const BunnyHelp()),
                                      (route) => false,
                                );
                              }
                            } catch (_) {}
                            if (args.isEmpty) return null;
                            try { return args.reduce((curr, next) => curr + next); } catch (_) { return args.first; }
                          },
                        );
                      },
                      onLoadStart: (c, u) async {
                        setState(() {
                          _loadStartTs = DateTime.now().millisecondsSinceEpoch;
                          _busy = true;
                        });
                        if (u != null) {
                          if (_isBareEmail(u)) {
                            try { await c.stopLoading(); } catch (_) {}
                            final mailto = _toMailto(u);
                            await _openMailWeb(mailto);
                            return;
                          }
                          final sch = u.scheme.toLowerCase();
                          if (sch != 'http' && sch != 'https') {
                            try { await c.stopLoading(); } catch (_) {}
                          }
                        }
                      },
                      onLoadError: (controller, url, code, message) async {
                        final now = DateTime.now().millisecondsSinceEpoch;
                        final ev = "InAppWebViewError(code=$code, message=$message)";
                        await postBunnyStat(
                          event: ev,
                          timeStart: now,
                          timeFinish: now,
                          url: url?.toString() ?? '',
                          appCarrot: _advisor.burrowId,
                          firstPageLoadTs: _firstPageTs,
                        );
                        if (mounted) setState(() => _busy = false);
                      },
                      onReceivedHttpError: (controller, request, errorResponse) async {
                        final now = DateTime.now().millisecondsSinceEpoch;
                        final ev = "HTTPError(status=${errorResponse.statusCode}, reason=${errorResponse.reasonPhrase})";
                        await postBunnyStat(
                          event: ev,
                          timeStart: now,
                          timeFinish: now,
                          url: request.url?.toString() ?? '',
                          appCarrot: _advisor.burrowId,
                          firstPageLoadTs: _firstPageTs,
                        );
                      },
                      onReceivedError: (controller, request, error) async {
                        final now = DateTime.now().millisecondsSinceEpoch;
                        final desc = (error.description ?? '').toString();
                        final ev = "WebResourceError(code=${error}, message=$desc)";
                        await postBunnyStat(
                          event: ev,
                          timeStart: now,
                          timeFinish: now,
                          url: request.url?.toString() ?? '',
                          appCarrot: _advisor.burrowId,
                          firstPageLoadTs: _firstPageTs,
                        );
                      },
                      onLoadStop: (c, u) async {
                        await c.evaluateJavascript(source: "console.log('Bunny Harbor up!');");

                        final urlStr = u?.toString() ?? '';
                        setState(() => _currentUrl = urlStr);

                        await _pushDevice();

                        if (urlStr.isNotEmpty && _afPushedForUrl[urlStr] != true) {
                          _afPushedForUrl[urlStr] = true;
                          await _pushAF(currentUrl: urlStr);
                        }

                        Future.delayed(const Duration(seconds: 20), () {
                          sendBunnyLoadedOnce(url: _currentUrl.toString(), timestart: _loadStartTs);
                        });

                        if (mounted) setState(() => _busy = false);
                      },
                      shouldOverrideUrlLoading: (c, action) async {
                        final uri = action.request.url;
                        if (uri == null) return NavigationActionPolicy.ALLOW;

                        if (_isBareEmail(uri)) {
                          final mailto = _toMailto(uri);
                          await _openMailWeb(mailto);
                          return NavigationActionPolicy.CANCEL;
                        }

                        final sch = uri.scheme.toLowerCase();

                        if (sch == 'mailto') {
                          await _openMailWeb(uri);
                          return NavigationActionPolicy.CANCEL;
                        }

                        if (sch == 'tel') {
                          await _openExternal(uri);
                          return NavigationActionPolicy.CANCEL;
                        }

                        if (_isPlatformish(uri)) {
                          final web = _httpize(uri);
                          if (web.scheme == 'http' || web.scheme == 'https') {
                            Navigator.push(context, MaterialPageRoute(builder: (_) => BunnyDeck(web.toString())));
                          } else {
                            await _openExternal(uri);
                          }
                          return NavigationActionPolicy.CANCEL;
                        }

                        if (sch != 'http' && sch != 'https') {
                          return NavigationActionPolicy.CANCEL;
                        }

                        return NavigationActionPolicy.ALLOW;
                      },
                      onCreateWindow: (c, req) async {
                        final uri = req.request.url;
                        if (uri == null) return false;

                        if (_isBareEmail(uri)) {
                          final mailto = _toMailto(uri);
                          await _openMailWeb(mailto);
                          return false;
                        }

                        final sch = uri.scheme.toLowerCase();

                        if (sch == 'mailto') {
                          await _openMailWeb(uri);
                          return false;
                        }

                        if (sch == 'tel') {
                          await _openExternal(uri);
                          return false;
                        }

                        if (_isPlatformish(uri)) {
                          final web = _httpize(uri);
                          if (web.scheme == 'http' || web.scheme == 'https') {
                            Navigator.push(context, MaterialPageRoute(builder: (_) => BunnyDeck(web.toString())));
                          } else {
                            await _openExternal(uri);
                          }
                          return false;
                        }

                        if (sch == 'http' || sch == 'https') {
                          c.loadUrl(urlRequest: URLRequest(url: uri));
                        }
                        return false;
                      },
                      onDownloadStartRequest: (c, req) async {
                        await _openExternal(req.url);
                      },
                    ),
                    Visibility(
                      visible: !_veil,
                      child: const CarrotSpinLoader(),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

// ============================================================================
// Внешний WebView (кроличий)
// ============================================================================
class BunnyDeck extends StatefulWidget {
  final String url;
  const BunnyDeck(this.url, {super.key});

  @override
  State<BunnyDeck> createState() => _BunnyDeckState();
}

class _BunnyDeckState extends State<BunnyDeck> {
  late InAppWebViewController _deck;

  @override
  Widget build(BuildContext context) {
    final night = MediaQuery.of(context).platformBrightness == Brightness.dark;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: night ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: InAppWebView(
          initialSettings: InAppWebViewSettings(
            javaScriptEnabled: true,
            disableDefaultErrorPage: true,
            mediaPlaybackRequiresUserGesture: false,
            allowsInlineMediaPlayback: true,
            allowsPictureInPictureMediaPlayback: true,
            useOnDownloadStart: true,
            javaScriptCanOpenWindowsAutomatically: true,
            useShouldOverrideUrlLoading: true,
            supportMultipleWindows: true,
          ),
          initialUrlRequest: URLRequest(url: WebUri(widget.url)),
          onWebViewCreated: (c) => _deck = c,
        ),
      ),
    );
  }
}

// ============================================================================
// Help (кроличий)
// ============================================================================
class BunnyHelp extends StatefulWidget {
  const BunnyHelp({super.key});
  @override
  State<BunnyHelp> createState() => _BunnyHelpState();
}

class _BunnyHelpState extends State<BunnyHelp> {
  InAppWebViewController? _ctrl;
  bool _spin = true;

  @override
  void initState() {
    print("load index");
    super.initState();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: SafeArea(
        child: Scaffold(
          backgroundColor: Colors.white,
          body: Stack(
            children: [
              InAppWebView(
                initialFile: 'assets/index.html',
                initialSettings: InAppWebViewSettings(
                  javaScriptEnabled: true,
                  supportZoom: false,
                  disableHorizontalScroll: false,
                  disableVerticalScroll: false,
                ),
                onWebViewCreated: (c) => _ctrl = c,
                onLoadStart: (c, u) => setState(() => _spin = true),
                onLoadStop: (c, u) async => setState(() => _spin = false),
                onLoadError: (c, u, code, msg) => setState(() => _spin = false),
              ),
              if (_spin) const CarrotSpinLoader(),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// Вышка-наблюдатель (кроличья)
// ============================================================================
class BunnyWatchtower extends StatefulWidget {
  final String url;
  const BunnyWatchtower(this.url, {super.key});

  @override
  State<BunnyWatchtower> createState() => _BunnyWatchtowerState();
}

class _BunnyWatchtowerState extends State<BunnyWatchtower> {
  @override
  Widget build(BuildContext context) {
    return BunnyDeck(widget.url);
  }
}

// ============================================================================
// Стартовый экран (кроличий)
// ============================================================================
class BunnyBurrow extends StatefulWidget {
  const BunnyBurrow({Key? key}) : super(key: key);

  @override
  State<BunnyBurrow> createState() => _BunnyBurrowState();
}

class _BunnyBurrowState extends State<BunnyBurrow> {
  final BunnyCarrotStore _carrotStore = BunnyCarrotStore();
  bool _once = false;
  Timer? _fallback;

  @override
  void initState() {
    super.initState();

    SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
      statusBarColor: Colors.white,
      statusBarIconBrightness: Brightness.dark,
      statusBarBrightness: Brightness.light,
    ));

    _prepare();
  }

  Future<void> _prepare() async {
    await _carrotStore.initOrGrow();
    // Канал и метод оставляем прежними для совместимости с нативом
    const ch = MethodChannel('com.example.egg/yolk');
    ch.setMethodCallHandler((call) async {
      if (call.method == 'setYolk') {
        final String s = call.arguments as String;
        if (s.isNotEmpty) _carrotStore.setCarrot(s);
      }
      return null;
    });

    _go(_carrotStore.carrot ?? "");
    _fallback = Timer(const Duration(seconds: 8), () {
      if (!_once) _go(_carrotStore.carrot ?? "");
    });
  }

  void _go(String sig) {
    if (_once) return;
    _once = true;
    _fallback?.cancel();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (context) => BunnyHarbor(carrot: sig)),
      );
    });
  }

  @override
  void dispose() {
    _fallback?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Colors.white,
      body: Center(child: CarrotSpinLoader()),
    );
  }
}

// ============================================================================
// main() (кроличий)
// ============================================================================
void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  if (Platform.isAndroid) {
    await InAppWebViewController.setWebContentsDebuggingEnabled(true);
  }
  tz_data.initializeTimeZones();

  runApp(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      home: const BunnyBurrow(),
    ),
  );
}