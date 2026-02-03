import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Story {
  _id: string;
  username: string;
  media_uri: string;
  media_type: string;
  comment?: string;
  budget?: number;
  likes: string[];
  comments: any[];
  donations: any[];
  created_at: string;
}

export default function Stories() {
  const { user, token } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Story[]>([]);

  useEffect(() => {
    if (user && token) {
      loadStories();
    }
  }, [user, token]);

  const loadStories = async () => {
    if (!token) return;
    
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data);
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadStories();
  };

  const handleLike = async (storyId: string) => {
    if (!token) return;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/stories/${storyId}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadStories(); // Reload to get updated likes
    } catch (error) {
      console.error('Error liking story:', error);
    }
  };

  const handleComment = async (storyId: string) => {
    setSelectedStory(stories.find(s => s._id === storyId) || null);
    setShowCommentModal(true);
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      const filtered = stories.filter(s => 
        s.username.toLowerCase().includes(query.toLowerCase()) ||
        s.comment?.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
    } else {
      setSearchResults([]);
    }
  };

  const handleNotificationPress = () => {
    if (!user) {
      // User already logged in if on this screen
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#8A2BE2', '#4169E1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.headerButton} onPress={() => setShowSearchModal(true)}>
            <Ionicons name="search" size={24} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={handleNotificationPress}>
            <Ionicons name="notifications-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Welcome Message */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeText}>
            Hoş geldin{user ? `, ${user.username}` : ''}!
          </Text>
          <Text style={styles.welcomeSubtext}>
            {stories.length > 0 
              ? `${stories.length} hikaye bulundu` 
              : 'Henüz hikaye yok, ilk sen paylaş!'}
          </Text>
        </View>

        {/* Stories List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : stories.length > 0 ? (
          stories.map((story) => (
            <View key={story._id} style={styles.storyCard}>
              {/* Story Header */}
              <View style={styles.storyHeader}>
                <View style={styles.userInfo}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={20} color="#8A2BE2" />
                  </View>
                  <Text style={styles.username}>@{story.username}</Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(story.created_at).toLocaleDateString('tr-TR')}
                </Text>
              </View>

              {/* Media Preview */}
              <View style={styles.mediaContainer}>
                <Image 
                  source={{ uri: story.media_uri }} 
                  style={styles.mediaImage}
                  resizeMode="cover"
                />
                {story.media_type === 'video' && (
                  <View style={styles.videoOverlay}>
                    <Ionicons name="play-circle" size={50} color="rgba(255,255,255,0.8)" />
                  </View>
                )}
              </View>

              {/* Story Info */}
              {story.comment && (
                <Text style={styles.storyComment}>{story.comment}</Text>
              )}

              {/* Action Buttons */}
              <View style={styles.actions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => handleLike(story._id)}
                >
                  <Ionicons 
                    name={story.likes.includes(user?.email || '') ? 'heart' : 'heart-outline'} 
                    size={24} 
                    color={story.likes.includes(user?.email || '') ? '#FF3B30' : '#333'} 
                  />
                  <Text style={styles.actionText}>{story.likes.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionButton}>
                  <Ionicons name="chatbubble-outline" size={22} color="#333" />
                  <Text style={styles.actionText}>{story.comments.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionButton}>
                  <Ionicons name="cash-outline" size={22} color="#00C853" />
                  <Text style={styles.actionText}>Donate</Text>
                </TouchableOpacity>

                {story.budget && (
                  <View style={styles.budgetBadge}>
                    <Text style={styles.budgetText}>${story.budget}</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        ) : (
          <View style={styles.placeholderContainer}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={styles.placeholderText}>Henüz Hikaye Yok</Text>
            <Text style={styles.placeholderSubtext}>
              Camera sekmesinden ilk hikayeni paylaş!
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  notificationButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  welcomeCard: {
    backgroundColor: '#FFF',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#666',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  storyCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  storyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  mediaContainer: {
    width: '100%',
    height: 300,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyComment: {
    padding: 15,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  budgetBadge: {
    marginLeft: 'auto',
    backgroundColor: '#00C853',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  budgetText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 40,
  },
});
