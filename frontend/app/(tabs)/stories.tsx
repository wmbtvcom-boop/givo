import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter, useFocusEffect } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import { Video } from 'expo-av';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Story {
  _id: string;
  user_id: string;
  username: string;
  media_uri: string | string[];  // Support both single and multiple
  media_type: string;
  comment?: string;
  budget?: number;
  duration?: string;
  likes: string[];
  comments: any[];
  donations: any[];
  viewed_by?: string[];
  created_at: string;
}

// Story Card Component - separate to manage its own state
const StoryCard = ({ story, user, onLike, onComment, onDelete, onUserProfile, allVideoRefs, registerVideoRef }: any) => {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [modalMediaIndex, setModalMediaIndex] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [imageScale, setImageScale] = useState(1);
  const mediaArray = Array.isArray(story.media_uri) ? story.media_uri : [story.media_uri];
  const lastTap = useRef<number>(0);
  const lastImageTap = useRef<number>(0);
  const videoRefs = useRef<any[]>([]);
  const modalVideoRef = useRef<any>(null);
  const scrollViewRef = useRef<any>(null);

  // Pause all videos
  const pauseAllVideos = () => {
    videoRefs.current.forEach(ref => {
      if (ref) {
        ref.pauseAsync().catch(() => {});
      }
    });
    if (modalVideoRef.current) {
      modalVideoRef.current.pauseAsync().catch(() => {});
    }
  };

  // Stop all videos when component unmounts
  useEffect(() => {
    return () => {
      videoRefs.current.forEach(ref => {
        if (ref) {
          ref.stopAsync().catch(() => {});
        }
      });
      if (modalVideoRef.current) {
        modalVideoRef.current.stopAsync().catch(() => {});
      }
    };
  }, []);

  const handleDoubleTap = () => {
    const now = Date.now();
    if (lastTap.current && now - lastTap.current < 300) {
      onLike(story._id);
    }
    lastTap.current = now;
  };

  const handleImageDoubleTap = () => {
    const now = Date.now();
    if (lastImageTap.current && now - lastImageTap.current < 300) {
      setImageScale(imageScale === 1 ? 2.5 : 1);
    }
    lastImageTap.current = now;
  };

  const openMediaPreview = (index: number) => {
    pauseAllVideos();
    setModalMediaIndex(index);
    setImageScale(1);
    setShowMediaModal(true);
  };

  const closeMediaPreview = () => {
    if (modalVideoRef.current) {
      modalVideoRef.current.stopAsync().catch(() => {});
    }
    setImageScale(1);
    setShowMediaModal(false);
  };

  return (
    <View style={styles.storyCard}>
      <View style={styles.storyHeader}>
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => onUserProfile && onUserProfile({ user_id: story.user_id, username: story.username })}
        >
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color="#8A2BE2" />
          </View>
          <View>
            <Text style={styles.username}>@{story.username}</Text>
            {mediaArray.length > 1 && (
              <Text style={{fontSize: 11, color: '#999'}}>
                {mediaArray.length} medya
              </Text>
            )}
          </View>
        </TouchableOpacity>
        
        {/* 3 Dots Menu */}
        <TouchableOpacity onPress={() => setShowMenu(!showMenu)}>
          <Ionicons name="ellipsis-vertical" size={22} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Menu Options */}
      {showMenu && (
        <View style={styles.menuDropdown}>
          {story.user_id === user?._id || story.user_id === user?.id ? (
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                Alert.alert(
                  'Hikayeyi Sil',
                  'Bu hikayeyi silmek istediğinden emin misin?',
                  [
                    { text: 'İptal', style: 'cancel' },
                    { 
                      text: 'Sil', 
                      style: 'destructive',
                      onPress: () => onDelete(story._id)
                    }
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
              <Text style={[styles.menuText, {color: '#FF3B30'}]}>Sil</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                Alert.alert('Rapor', 'Hikaye raporlandı');
              }}
            >
              <Ionicons name="flag-outline" size={20} color="#FF3B30" />
              <Text style={[styles.menuText, {color: '#FF3B30'}]}>Rapor Et</Text>
            </TouchableOpacity>
          )}
        </View>
      )}


      <View style={styles.mediaContainer}>
        {mediaArray.length > 1 ? (
          <ScrollView 
            ref={scrollViewRef}
            horizontal 
            pagingEnabled 
            showsHorizontalScrollIndicator={false}
            onScroll={() => pauseAllVideos()}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_WIDTH - 40));
              setCurrentMediaIndex(index);
            }}
            style={{width: '100%', height: '100%'}}
          >
            {mediaArray.map((uri: string, idx: number) => {
              const isVideo = uri.includes('.mp4') || uri.includes('.mov') || uri.includes('video');
              return (
                <View key={idx} style={{width: SCREEN_WIDTH - 40, height: 300}}>
                  <TouchableWithoutFeedback onPress={() => openMediaPreview(idx)}>
                    <View style={{width: '100%', height: '100%'}}>
                      {isVideo ? (
                        <Video
                          ref={(ref) => { 
                            if (ref) {
                              videoRefs.current[idx] = ref;
                              registerVideoRef(ref);
                            }
                          }}
                          source={{ uri }}
                          style={{width: '100%', height: '100%'}}
                          useNativeControls
                          resizeMode="contain"
                          shouldPlay={false}
                        />
                      ) : (
                        <Image 
                          source={{ uri }} 
                          style={{width: '100%', height: '100%'}} 
                          resizeMode="cover" 
                        />
                      )}
                    </View>
                  </TouchableWithoutFeedback>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <TouchableWithoutFeedback onPress={() => openMediaPreview(0)}>
            <View style={{width: '100%', height: 300}}>
              {mediaArray[0]?.includes('.mp4') || mediaArray[0]?.includes('.mov') || mediaArray[0]?.includes('video') ? (
                <Video
                  ref={(ref) => { 
                    if (ref) {
                      videoRefs.current[0] = ref;
                      registerVideoRef(ref);
                    }
                  }}
                  source={{ uri: mediaArray[0] }}
                  style={styles.mediaImage}
                  useNativeControls
                  resizeMode="contain"
                  shouldPlay={false}
                />
              ) : (
                <Image 
                  source={{ uri: mediaArray[0] }} 
                  style={styles.mediaImage} 
                  resizeMode="cover" 
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        )}
        
        {mediaArray.length > 1 && (
          <View style={styles.mediaCounter}>
            <Text style={styles.mediaCounterText}>
              {currentMediaIndex + 1}/{mediaArray.length}
            </Text>
          </View>
        )}
      </View>

      {story.comment && <Text style={styles.comment}>{story.comment}</Text>}

      {story.viewed_by && story.viewed_by.length > 0 && (
        <View style={{paddingHorizontal: 15, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0'}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Ionicons name="eye-outline" size={16} color="#666" />
            <Text style={{fontSize: 13, color: '#666'}}>{story.viewed_by.length} kişi gördü</Text>
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onLike(story._id)}>
          <Ionicons 
            name={story.likes.includes(user?.email || '') ? 'heart' : 'heart-outline'} 
            size={24} 
            color={story.likes.includes(user?.email || '') ? '#FF3B30' : '#333'} 
          />
          <Text style={styles.actionText}>{story.likes.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onComment(story)}>
          <Ionicons name="chatbubble-outline" size={22} color="#333" />
          <Text style={styles.actionText}>{story.comments.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert('Donate', 'Bağış yapılacak')}>
          <Ionicons name="cash-outline" size={22} color="#00C853" />
          <Text style={styles.actionText}>Donate</Text>
        </TouchableOpacity>
      </View>

      {/* Full Screen Media Modal with Double-Tap Zoom */}
      <Modal visible={showMediaModal} transparent={true} animationType="fade" onRequestClose={closeMediaPreview}>
        <View style={{flex: 1, backgroundColor: '#000'}}>
          <TouchableOpacity 
            style={{position: 'absolute', top: 50, right: 20, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: 25, padding: 12}}
            onPress={closeMediaPreview}
          >
            <Ionicons name="close" size={32} color="#FFF" />
          </TouchableOpacity>
          
          <View style={{position: 'absolute', top: 50, left: 20, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 15, paddingHorizontal: 15, paddingVertical: 8}}>
            <Text style={{color: '#FFF', fontSize: 12, fontWeight: '500'}}>
              {imageScale === 1 ? 'Çift tıkla = Zoom' : 'Zoom: 2.5x'}
            </Text>
          </View>
          
          {mediaArray.length > 0 && (
            <ScrollView 
              horizontal 
              pagingEnabled={imageScale === 1}
              scrollEnabled={imageScale === 1}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                if (imageScale === 1) {
                  const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                  setModalMediaIndex(index);
                  if (modalVideoRef.current) {
                    modalVideoRef.current.pauseAsync().catch(() => {});
                  }
                }
              }}
              style={{flex: 1}}
            >
              {mediaArray.map((uri: string, idx: number) => {
                const isVideo = uri.includes('.mp4') || uri.includes('.mov') || uri.includes('video');
                return (
                  <View key={idx} style={{width: SCREEN_WIDTH, height: '100%', justifyContent: 'center', alignItems: 'center'}}>
                    {isVideo ? (
                      <Video
                        ref={modalVideoRef}
                        source={{ uri }}
                        style={{width: SCREEN_WIDTH, height: '70%'}}
                        useNativeControls
                        resizeMode="contain"
                        shouldPlay={idx === modalMediaIndex}
                      />
                    ) : (
                      <TouchableWithoutFeedback onPress={handleImageDoubleTap}>
                        <Image 
                          source={{ uri }} 
                          style={{
                            width: SCREEN_WIDTH * imageScale, 
                            height: '80%',
                            transform: [{ scale: imageScale }]
                          }} 
                          resizeMode="contain" 
                        />
                      </TouchableWithoutFeedback>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
          
          {mediaArray.length > 1 && (
            <View style={{position: 'absolute', bottom: 50, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20}}>
              <Text style={{color: '#FFF', fontSize: 16, fontWeight: '600'}}>
                {modalMediaIndex + 1}/{mediaArray.length}
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default function Stories() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [friendshipStatus, setFriendshipStatus] = useState<string>('');
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const lastTap = useRef<{[key: string]: number}>({});
  const allVideoRefs = useRef<any[]>([]);

  // Pause all videos when screen loses focus (e.g., navigating to chat)
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        // Pause all videos when leaving the screen
        allVideoRefs.current.forEach(ref => {
          if (ref) {
            ref.pauseAsync().catch(() => {});
          }
        });
      };
    }, [])
  );

  useEffect(() => {
    if (user && token) {
      loadStories();
    }
  }, [user, token]);

  // Pause all videos when opening modals
  useEffect(() => {
    if (showCommentModal || showSearchModal || showUserProfileModal) {
      pauseAllVideos();
    }
  }, [showCommentModal, showSearchModal, showUserProfileModal]);

  // Load friendship status when user profile opens
  useEffect(() => {
    if (selectedUser && token) {
      loadFriendshipStatus();
    }
  }, [selectedUser]);

  const loadFriendshipStatus = async () => {
    if (!token || !selectedUser?.user_id) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/friends/status/${selectedUser.user_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFriendshipStatus(response.data.status);
    } catch (error) {
      console.error('Error loading friendship status:', error);
    }
  };

  const pauseAllVideos = () => {
    allVideoRefs.current.forEach(ref => {
      if (ref) {
        ref.pauseAsync().catch(() => {});
      }
    });
  };

  const registerVideoRef = (ref: any) => {
    if (ref && !allVideoRefs.current.includes(ref)) {
      allVideoRefs.current.push(ref);
    }
  };

  const handleUserProfile = (story: Story) => {
    setSelectedUser(story);
    setShowUserProfileModal(true);
  };

  const handleSendFriendRequest = async () => {
    if (!token || !selectedUser) return;
    try {
      await axios.post(`${BACKEND_URL}/api/friends/request`,
        { friend_email: selectedUser.username },
        { headers: { Authorization: `Bearer ${token}` } });
      Alert.alert('Başarılı', 'Arkadaşlık isteği gönderildi');
      setShowUserProfileModal(false);
    } catch (error: any) {
      console.error('Error sending friend request:', error);
      Alert.alert('Hata', error.response?.data?.detail || 'İstek gönderilemedi');
    }
  };

  const handleChat = () => {
    setShowUserProfileModal(false);
    router.push('/(tabs)/chat');
  };

  const loadStories = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data || []);
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDoubleTap = async (storyId: string) => {
    const now = Date.now();
    if (lastTap.current[storyId] && now - lastTap.current[storyId] < 300) {
      await handleLike(storyId);
    }
    lastTap.current[storyId] = now;
  };

  const handleLike = async (storyId: string) => {
    if (!token) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${storyId}/like`, {}, 
        { headers: { Authorization: `Bearer ${token}` } });
      loadStories();
    } catch (error) {
      console.error('Error liking story:', error);
    }
  };

  const handleDelete = async (storyId: string) => {
    if (!token) return;
    try {
      await axios.delete(`${BACKEND_URL}/api/stories/${storyId}`, 
        { headers: { Authorization: `Bearer ${token}` } });
      Alert.alert('Başarılı', 'Hikaye silindi');
      loadStories();
    } catch (error: any) {
      console.error('Error deleting story:', error);
      Alert.alert('Hata', error.response?.data?.detail || 'Hikaye silinemedi');
    }
  };

  const handleUserProfile = (userData: any) => {
    setSelectedUser(userData);
    setShowUserProfileModal(true);
  };

  const handleSendFriendRequest = async () => {
    if (!token || !selectedUser) return;
    try {
      await axios.post(`${BACKEND_URL}/api/friends/request`, 
        { to_user: selectedUser.user_id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('Başarılı', 'Arkadaşlık isteği gönderildi!');
      setShowUserProfileModal(false);
      loadFriendshipStatus();
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'İstek gönderilemedi');
    }
  };

  const handleChatWithUser = () => {
    setShowUserProfileModal(false);
    router.push('/(tabs)/chat');
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } });
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error commenting:', error);
    }
  };

  const searchResults = searchQuery 
    ? stories.filter(s => s.username.toLowerCase().includes(searchQuery.toLowerCase()))
    : stories;

  // Separate 24hr stories for circles
  const shortStories = stories.filter(s => s.duration === '24hr');
  const userStories = shortStories.reduce((acc: any, story) => {
    if (!acc[story.username]) {
      acc[story.username] = [];
    }
    acc[story.username].push(story);
    return acc;
  }, {});

  if (!user) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.header}>
          <Text style={styles.headerTitle}>Hikayeler</Text>
        </LinearGradient>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <TouchableOpacity 
            style={{backgroundColor: '#8A2BE2', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 25}}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={{color: '#FFF', fontSize: 16, fontWeight: 'bold'}}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => router.push('/(tabs)/friends')} style={styles.headerBtn}>
            <Ionicons name="people" size={24} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSearchModal(true)} style={styles.headerBtn}>
            <Ionicons name="search" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Story Circles */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storyCircles}>
        <TouchableOpacity style={styles.storyCircleItem} onPress={() => router.push('/(tabs)/camera')}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.storyCircle}>
            <Ionicons name="add" size={30} color="#FFF" />
          </LinearGradient>
          <Text style={styles.storyCircleText}>Your Story</Text>
        </TouchableOpacity>

        {Object.keys(userStories).map((username, index) => (
          <TouchableOpacity key={index} style={styles.storyCircleItem}>
            <LinearGradient colors={['#FF6B9D', '#C06C84', '#6C5B7B']} style={styles.storyCircleBorder}>
              <View style={styles.storyCircle}>
                <Ionicons name="person" size={30} color="#8A2BE2" />
              </View>
            </LinearGradient>
            <Text style={styles.storyCircleText} numberOfLines={1}>{username}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={{paddingTop: 20, paddingBottom: 100}} 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStories(); }} tintColor="#8A2BE2" />}
      >
        {loading ? (
          <View style={{padding: 40, alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : stories.length > 0 ? (
          stories.map((story) => (
            <StoryCard 
              key={story._id}
              story={story}
              user={user}
              onLike={handleLike}
              onComment={(s) => { setSelectedStory(s); setShowCommentModal(true); }}
              onDelete={handleDelete}
              onUserProfile={handleUserProfile}
              allVideoRefs={allVideoRefs}
              registerVideoRef={registerVideoRef}
            />
          ))
        ) : (
          <View style={{alignItems: 'center', paddingVertical: 60}}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20}}>Henüz Hikaye Yok</Text>
            <Text style={{fontSize: 15, color: '#666', marginTop: 10}}>Kamera'ya git ve hikaye paylaş!</Text>
          </View>
        )}
      </ScrollView>

      {/* Comment Modal */}
      <Modal visible={showCommentModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1, justifyContent: 'flex-end'}}>
          <TouchableWithoutFeedback onPress={() => setShowCommentModal(false)}>
            <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'}} />
          </TouchableWithoutFeedback>
          <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, maxHeight: '70%'}}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15}}>
              <Text style={{fontSize: 18, fontWeight: 'bold'}}>Yorumlar</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{maxHeight: 300}}>
              {selectedStory?.comments.map((c, i) => (
                <View key={i} style={{marginBottom: 15}}>
                  <Text style={{fontSize: 14, fontWeight: '600', color: '#8A2BE2'}}>@{c.username}</Text>
                  <Text style={{fontSize: 14, color: '#333', marginTop: 3}}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
              <TextInput 
                style={{flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10}} 
                placeholder="Yorum yaz..." 
                value={commentText} 
                onChangeText={setCommentText} 
              />
              <TouchableOpacity onPress={submitComment}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Search Modal */}
      <Modal visible={showSearchModal} animationType="slide">
        <View style={{flex: 1, backgroundColor: '#F5F5F5'}}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} style={{paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 15}}>
            <TouchableOpacity onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
              <Ionicons name="arrow-back" size={28} color="#FFF" />
            </TouchableOpacity>
            <View style={{flex: 1, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, gap: 10}}>
              <Ionicons name="search" size={20} color="#FFF" />
              <TextInput 
                style={{flex: 1, color: '#FFF', fontSize: 16}} 
                placeholder="Ara..." 
                value={searchQuery} 
                onChangeText={setSearchQuery} 
                placeholderTextColor="rgba(255,255,255,0.7)" 
                autoFocus 
              />
            </View>
          </LinearGradient>
          <ScrollView>
            {searchResults.map(s => (
              <TouchableOpacity 
                key={s._id} 
                style={{flexDirection: 'row', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 12, borderRadius: 12, gap: 12}} 
                onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}
              >
                <Image source={{ uri: s.media_uri }} style={{width: 60, height: 60, borderRadius: 8}} />
                <View style={{flex: 1}}>
                  <Text style={{fontSize: 16, fontWeight: '600'}}>@{s.username}</Text>
                  {s.comment && <Text style={{fontSize: 13, color: '#666'}} numberOfLines={1}>{s.comment}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* User Profile Modal */}
      <Modal visible={showUserProfileModal} animationType="slide" transparent={true}>
        <TouchableWithoutFeedback onPress={() => setShowUserProfileModal(false)}>
          <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'}}>
            <TouchableWithoutFeedback>
              <View style={{backgroundColor: '#FFF', borderRadius: 20, padding: 30, width: '85%', alignItems: 'center'}}>
                <View style={{width: 80, height: 80, borderRadius: 40, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', marginBottom: 15}}>
                  <Ionicons name="person" size={40} color="#8A2BE2" />
                </View>
                <Text style={{fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 5}}>@{selectedUser?.username}</Text>
                <Text style={{fontSize: 14, color: '#666', marginBottom: 25}}>Kullanıcı Profili</Text>
                
                <View style={{width: '100%', gap: 12}}>
                  <TouchableOpacity 
                    style={{backgroundColor: '#8A2BE2', paddingVertical: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8}}
                    onPress={handleChat}
                  >
                    <Ionicons name="chatbubble" size={20} color="#FFF" />
                    <Text style={{color: '#FFF', fontSize: 16, fontWeight: '600'}}>Mesaj Gönder</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={{backgroundColor: '#FF3B30', paddingVertical: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8}}
                    onPress={handleSendFriendRequest}
                  >
                    <Ionicons name="heart" size={20} color="#FFF" />
                    <Text style={{color: '#FFF', fontSize: 16, fontWeight: '600'}}>Arkadaş Ekle</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={{backgroundColor: '#F0F0F0', paddingVertical: 14, borderRadius: 12}}
                    onPress={() => setShowUserProfileModal(false)}
                  >
                    <Text style={{color: '#333', fontSize: 16, fontWeight: '600', textAlign: 'center'}}>İptal</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  headerActions: { flexDirection: 'row', gap: 10 },
  headerBtn: { padding: 8 },
  searchBtn: { padding: 8 },
  
  storyCircles: { paddingVertical: 10, paddingHorizontal: 10, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', maxHeight: 110 },
  storyCircleItem: { alignItems: 'center', marginHorizontal: 6, width: 70 },
  storyCircleBorder: { width: 64, height: 64, borderRadius: 32, padding: 2, marginBottom: 5 },
  storyCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  storyCircleText: { fontSize: 11, color: '#333', maxWidth: 70, textAlign: 'center' },
  
  content: { flex: 1 },
  storyCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 15, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  username: { fontSize: 16, fontWeight: '600', color: '#333' },
  mediaContainer: { width: '100%', height: 300, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  mediaImage: { width: '100%', height: '100%' },
  mediaCounter: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 },
  mediaCounterText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  comment: { padding: 15, fontSize: 14, color: '#333' },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 14, color: '#666', fontWeight: '600' },
  
  menuDropdown: { 
    position: 'absolute', 
    top: 50, 
    right: 15, 
    backgroundColor: '#FFF', 
    borderRadius: 12, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.25, 
    shadowRadius: 8, 
    elevation: 5,
    zIndex: 1000,
    minWidth: 150
  },
  menuItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 14,
    borderBottomWidth: 0
  },
  menuText: { 
    fontSize: 15, 
    fontWeight: '500' 
  },
});
