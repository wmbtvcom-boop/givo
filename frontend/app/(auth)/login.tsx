import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Lütfen tüm alanları doldurun');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      router.replace('/(tabs)/stories');
    } catch (error: any) {
      Alert.alert('Giriş Başarısız', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient
        colors={['#667eea', '#764ba2', '#f093fb']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <Animated.View 
          style={[
            styles.content,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          {/* Logo */}
          <Animatable.View 
            animation="pulse" 
            iterationCount="infinite" 
            duration={2000}
            style={styles.logoContainer}
          >
            <LinearGradient
              colors={['#FFFFFF', '#F0F0F0']}
              style={styles.logoCircle}
            >
              <Ionicons name="camera" size={60} color="#667eea" />
            </LinearGradient>
          </Animatable.View>

          {/* Title */}
          <Animatable.Text animation="fadeInDown" delay={300} style={styles.title}>
            Welcome Back
          </Animatable.Text>
          <Animatable.Text animation="fadeInDown" delay={500} style={styles.subtitle}>
            Hikayeni paylaş!
          </Animatable.Text>

          {/* Input Fields */}
          <Animatable.View animation="fadeInRight" delay={700} style={styles.inputWrapper}>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={22} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#999"
              />
            </View>
          </Animatable.View>

          <Animatable.View animation="fadeInRight" delay={900} style={styles.inputWrapper}>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={22} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholderTextColor="#999"
              />
            </View>
          </Animatable.View>

          {/* Forgot Password */}
          <Animatable.View animation="fadeIn" delay={1100}>
            <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
              <Text style={styles.forgotText}>Şifremi Unuttum?</Text>
            </TouchableOpacity>
          </Animatable.View>

          {/* Login Button */}
          <Animatable.View animation="fadeInUp" delay={1300}>
            <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginButton}
              >
                <Text style={styles.loginButtonText}>
                  {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                </Text>
                <Ionicons name="arrow-forward" size={20} color="#FFF" />
              </LinearGradient>
            </TouchableOpacity>
          </Animatable.View>

          {/* Sign Up Link */}
          <Animatable.View animation="fadeIn" delay={1500} style={styles.signupContainer}>
            <Text style={styles.signupText}>Hesabın yok mu? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.signupLink}>Kayıt Ol</Text>
            </TouchableOpacity>
          </Animatable.View>

          {/* Social Login */}
          <Animatable.View animation="fadeIn" delay={1700} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>veya</Text>
            <View style={styles.dividerLine} />
          </Animatable.View>

          <Animatable.View animation="fadeInUp" delay={1900} style={styles.socialContainer}>
            <TouchableOpacity style={styles.socialButton}>
              <Ionicons name="logo-facebook" size={24} color="#1877F2" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton}>
              <Ionicons name="logo-google" size={24} color="#EA4335" />
            </TouchableOpacity>
          </Animatable.View>
        </Animated.View>

        {/* Floating Particles */}
        {Array.from({ length: 15 }).map((_, i) => (
          <Animatable.View
            key={i}
            animation="fadeIn"
            delay={i * 200}
            style={[
              styles.particle,
              {
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                width: Math.random() * 8 + 4,
                height: Math.random() * 8 + 4,
              },
            ]}
          />
        ))}
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { flex: 1, justifyContent: 'center', padding: 20 },
  content: { alignItems: 'center', maxWidth: 400, width: '100%', alignSelf: 'center' },
  
  logoContainer: { marginBottom: 30 },
  logoCircle: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 15, elevation: 10 },
  
  title: { fontSize: 32, fontWeight: 'bold', color: '#FFF', marginBottom: 8, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 8 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.9)', marginBottom: 40 },
  
  inputWrapper: { width: '100%', marginBottom: 15 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 15, paddingHorizontal: 20, paddingVertical: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, color: '#333' },
  
  forgotText: { color: '#FFF', fontSize: 14, marginTop: 10, marginBottom: 30, textDecorationLine: 'underline' },
  
  loginButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 40, borderRadius: 30, width: '100%', shadowColor: '#667eea', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8, gap: 10 },
  loginButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  
  signupContainer: { flexDirection: 'row', marginTop: 25 },
  signupText: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  signupLink: { color: '#FFF', fontSize: 14, fontWeight: 'bold', textDecorationLine: 'underline' },
  
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 25, width: '100%' },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  dividerText: { marginHorizontal: 15, color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  
  socialContainer: { flexDirection: 'row', gap: 20 },
  socialButton: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  
  particle: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 100 },
});
