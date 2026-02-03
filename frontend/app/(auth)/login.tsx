import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';

const { width, height } = Dimensions.get('window');

// Weather particle component
const WeatherParticle = ({ type, delay }: { type: 'rain' | 'snow' | 'sun', delay: number }) => {
  const translateY = new Animated.Value(-50);
  const opacity = new Animated.Value(0);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: type === 'sun' ? 0.8 : 0.6,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: height + 50,
            duration: type === 'rain' ? 2000 : type === 'snow' ? 4000 : 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  if (type === 'sun') {
    return (
      <Animated.View
        style={[
          styles.sunRay,
          {
            opacity,
            transform: [{ rotate: `${delay}deg` }],
          },
        ]}
      />
    );
  }

  return (
    <Animated.View
      style={[
        type === 'rain' ? styles.rainDrop : styles.snowFlake,
        {
          opacity,
          transform: [{ translateY }],
          left: `${Math.random() * 100}%`,
        },
      ]}
    >
      {type === 'snow' && <Text style={styles.snowText}>❄</Text>}
    </Animated.View>
  );
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [weather, setWeather] = useState<'rain' | 'snow' | 'sunny'>('sunny');
  const { login } = useAuth();
  const router = useRouter();

  // Determine weather based on time/season
  useEffect(() => {
    const month = new Date().getMonth();
    if (month >= 11 || month <= 1) {
      setWeather('snow'); // Winter
    } else if (month >= 6 && month <= 8) {
      setWeather('sunny'); // Summer
    } else {
      setWeather('rain'); // Spring/Fall
    }
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      router.replace('/(tabs)/stories');
    } catch (error: any) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const gradientColors = 
    weather === 'snow' ? ['#B4D4FF', '#86B6F6', '#176B87'] :
    weather === 'rain' ? ['#4A5C6A', '#748D92', '#9CAFAA'] :
    ['#FF6B9D', '#C06C84', '#6C5B7B', '#355C7D'];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Weather Effects */}
        {weather === 'rain' && Array.from({ length: 30 }).map((_, i) => (
          <WeatherParticle key={i} type="rain" delay={i * 100} />
        ))}
        {weather === 'snow' && Array.from({ length: 20 }).map((_, i) => (
          <WeatherParticle key={i} type="snow" delay={i * 200} />
        ))}
        {weather === 'sunny' && Array.from({ length: 8 }).map((_, i) => (
          <WeatherParticle key={i} type="sun" delay={i * 45} />
        ))}

        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* Left Sidebar */}
          <LinearGradient
            colors={['rgba(138, 43, 226, 0.9)', 'rgba(65, 105, 225, 0.9)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.sidebar}
          >
            <Animatable.View animation="fadeInLeft" delay={100} style={styles.sidebarItem}>
              <View style={styles.activeIndicator} />
              <Text style={styles.sidebarText}>Login</Text>
            </Animatable.View>
            <Animatable.View animation="fadeInLeft" delay={300}>
              <TouchableOpacity
                style={styles.sidebarItem}
                onPress={() => router.push('/(auth)/register')}
              >
                <Text style={styles.sidebarText}>Sign Up</Text>
              </TouchableOpacity>
            </Animatable.View>
            <Animatable.View animation="fadeInLeft" delay={500}>
              <TouchableOpacity
                style={styles.sidebarItem}
                onPress={() => router.push('/(auth)/forgot-password')}
              >
                <Text style={styles.sidebarText}>Forgot Password</Text>
              </TouchableOpacity>
            </Animatable.View>
          </LinearGradient>

          {/* Main Content */}
          <View style={styles.mainContent}>
            {/* Animated Icon */}
            <Animatable.View 
              animation="bounceIn" 
              delay={200}
              style={styles.illustrationContainer}
            >
              <View style={styles.illustrationPlaceholder}>
                <Animatable.View animation="pulse" iterationCount="infinite" duration={2000}>
                  <Ionicons name="storefront" size={80} color="#8A2BE2" />
                </Animatable.View>
              </View>
            </Animatable.View>

            {/* Welcome Text */}
            <Animatable.Text animation="fadeInDown" delay={400} style={styles.welcomeText}>
              Welcome
            </Animatable.Text>
            <Animatable.Text animation="fadeInDown" delay={600} style={styles.loginTitle}>
              Login
            </Animatable.Text>

            {/* Email Input */}
            <Animatable.View animation="fadeInRight" delay={800} style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="john123@gmail.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#999"
              />
            </Animatable.View>

            {/* Password Input */}
            <Animatable.View animation="fadeInRight" delay={1000} style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholderTextColor="#999"
              />
            </Animatable.View>

            {/* Remember Me & Forgot Password */}
            <Animatable.View animation="fadeIn" delay={1200} style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberMeContainer}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <Animatable.View 
                  animation={rememberMe ? 'bounceIn' : undefined}
                  style={[styles.checkbox, rememberMe && styles.checkboxActive]}
                >
                  {rememberMe && <Ionicons name="checkmark" size={16} color="#FFF" />}
                </Animatable.View>
                <Text style={styles.rememberMeText}>Remember Me</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
            </Animatable.View>

            {/* Login Button */}
            <Animatable.View animation="fadeInUp" delay={1400}>
              <TouchableOpacity onPress={handleLogin} disabled={loading}>
                <LinearGradient
                  colors={['#8A2BE2', '#4169E1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.loginButton}
                >
                  <Text style={styles.loginButtonText}>
                    {loading ? 'Logging in...' : 'Login'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animatable.View>

            {/* Social Login */}
            <Animatable.View animation="fadeIn" delay={1600} style={styles.socialLoginContainer}>
              <Text style={styles.socialLoginText}>Also Login With</Text>
              <View style={styles.socialIcons}>
                <Animatable.View animation="bounceIn" delay={1800}>
                  <TouchableOpacity style={[styles.socialButton, styles.facebookButton]}>
                    <Ionicons name="logo-facebook" size={24} color="#FFF" />
                  </TouchableOpacity>
                </Animatable.View>
                <Animatable.View animation="bounceIn" delay={2000}>
                  <TouchableOpacity style={[styles.socialButton, styles.googleButton]}>
                    <Ionicons name="logo-google" size={24} color="#4285F4" />
                  </TouchableOpacity>
                </Animatable.View>
              </View>
            </Animatable.View>

            {/* Weather Info */}
            <Animatable.View animation="fadeIn" delay={2200} style={styles.weatherInfo}>
              <Ionicons 
                name={weather === 'rain' ? 'rainy' : weather === 'snow' ? 'snow' : 'sunny'} 
                size={20} 
                color="rgba(255,255,255,0.7)" 
              />
              <Text style={styles.weatherText}>
                {weather === 'rain' ? 'Rainy Day' : weather === 'snow' ? 'Snowy Day' : 'Sunny Day'}
              </Text>
            </Animatable.View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 120,
    paddingTop: 100,
    paddingHorizontal: 20,
    zIndex: 10,
  },
  sidebarItem: {
    marginBottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFF',
    marginRight: 10,
  },
  sidebarText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  mainContent: {
    flex: 1,
    marginLeft: 120,
    paddingHorizontal: 30,
    paddingTop: 60,
    paddingBottom: 40,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  illustrationPlaceholder: {
    width: 200,
    height: 120,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 10,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  loginTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 30,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#FFF',
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: '#FFF',
  },
  rememberMeText: {
    fontSize: 14,
    color: '#FFF',
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  loginButton: {
    borderRadius: 25,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#8A2BE2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 5,
  },
  loginButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  socialLoginContainer: {
    alignItems: 'center',
  },
  socialLoginText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 15,
  },
  socialIcons: {
    flexDirection: 'row',
    gap: 15,
  },
  socialButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  facebookButton: {
    backgroundColor: '#1877F2',
  },
  googleButton: {
    backgroundColor: '#FFF',
  },
  weatherInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 8,
  },
  weatherText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontWeight: '500',
  },
  // Weather Effects
  rainDrop: {
    position: 'absolute',
    width: 2,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 2,
  },
  snowFlake: {
    position: 'absolute',
  },
  snowText: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  sunRay: {
    position: 'absolute',
    top: 100,
    right: 50,
    width: 100,
    height: 3,
    backgroundColor: 'rgba(255, 223, 0, 0.6)',
    transformOrigin: 'left center',
  },
});
