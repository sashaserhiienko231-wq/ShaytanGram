import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'src/core/di/injection_container.dart';
import 'src/core/services/auth_service.dart';
import 'src/core/services/socket_service.dart';
import 'src/core/theme/app_theme.dart';
import 'src/presentation/bloc/auth/auth_bloc.dart';
import 'src/presentation/bloc/chat/chat_bloc.dart';
import 'src/presentation/bloc/message/message_bloc.dart';
import 'src/presentation/bloc/user/user_bloc.dart';
import 'src/presentation/pages/auth/auth_page.dart';
import 'src/presentation/pages/main/main_page.dart';
import 'src/presentation/pages/splash/splash_page.dart';

class ShaytanGramApp extends StatelessWidget {
  const ShaytanGramApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(
          create: (context) => AuthBloc(sl<AuthService>()),
        ),
        BlocProvider(
          create: (context) => ChatBloc(sl<SocketService>()),
        ),
        BlocProvider(
          create: (context) => MessageBloc(sl<SocketService>()),
        ),
        BlocProvider(
          create: (context) => UserBloc(sl<AuthService>()),
        ),
      ],
      child: MaterialApp(
        title: 'ShaytanGram',
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        themeMode: ThemeMode.system,
        home: const SplashPage(),
        onGenerateRoute: (settings) {
          switch (settings.name) {
            case '/auth':
              return MaterialPageRoute(
                builder: (context) => const AuthPage(),
              );
            case '/main':
              return MaterialPageRoute(
                builder: (context) => const MainPage(),
              );
            default:
              return MaterialPageRoute(
                builder: (context) => const SplashPage(),
              );
          }
        },
        debugShowCheckedModeBanner: false,
      ),
    );
  }
}
