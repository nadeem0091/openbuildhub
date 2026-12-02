
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"target_id": string | null,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"blocked_hashes": {
                  Row: {
                    "created_at": string,"created_by": string | null,"reason": string,"sha256": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"reason": string,"sha256": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"reason"?: string,"sha256"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocked_hashes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocked_hashes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bookmarks": {
                  Row: {
                    "created_at": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookmarks_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookmarks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookmarks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"parent_id": string | null,"position": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"parent_id"?: string | null,"position"?: number,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"parent_id"?: string | null,"position"?: number,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"downloads": {
                  Row: {
                    "created_at": string,"day": string,"file_id": string,"id": number,"ip_hash": string,"product_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day"?: string,"file_id": string,"id"?: never,"ip_hash": string,"product_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"file_id"?: string,"id"?: never,"ip_hash"?: string,"product_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "downloads_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "product_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "downloads_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "downloads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "downloads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"external_links": {
                  Row: {
                    "created_at": string,"id": string,"kind": Database["public"]['Enums']["link_kind"],"url": string,"verified": boolean,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["link_kind"],"url": string,"verified"?: boolean,"version_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["link_kind"],"url"?: string,"verified"?: boolean,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "external_links_version_id_fkey"
      columns: ["version_id"]
isOneToOne: false
      referencedRelation: "product_versions"
      referencedColumns: ["id"]
    }
                  ]
                },"file_scan_results": {
                  Row: {
                    "created_at": string,"details": NonNullable<Json>,"file_id": string,"id": string,"scanner": string,"scanner_version": string | null,"verdict": Database["public"]['Enums']["scan_verdict"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"file_id": string,"id"?: string,"scanner": string,"scanner_version"?: string | null,"verdict": Database["public"]['Enums']["scan_verdict"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"file_id"?: string,"id"?: string,"scanner"?: string,"scanner_version"?: string | null,"verdict"?: Database["public"]['Enums']["scan_verdict"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "file_scan_results_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "product_files"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"follower_id": string,"following_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"follower_id": string,"following_id": string
                  }
                  Update: {
                    "created_at"?: string,"follower_id"?: string,"following_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_following_id_fkey"
      columns: ["following_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_following_id_fkey"
      columns: ["following_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_settings": {
                  Row: {
                    "description": string,"is_public": boolean,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"is_public"?: boolean,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "description"?: string,"is_public"?: boolean,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "platform_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_files": {
                  Row: {
                    "apk_cert_sha256": string | null,"apk_package": string | null,"approval_source": string | null,"approval_status": Database["public"]['Enums']["file_approval"],"approved_at": string | null,"created_at": string,"declared_size": number,"detected_type": string | null,"extension": string,"id": string,"is_primary": boolean,"original_filename": string,"product_id": string,"rejected_reason": string | null,"scan_status": Database["public"]['Enums']["scan_status"],"scanned_at": string | null,"sha256": string | null,"signer_name": string | null,"size_bytes": number | null,"storage_bucket": string,"storage_key": string,"updated_at": string,"uploader_id": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apk_cert_sha256"?: string | null,"apk_package"?: string | null,"approval_source"?: string | null,"approval_status"?: Database["public"]['Enums']["file_approval"],"approved_at"?: string | null,"created_at"?: string,"declared_size": number,"detected_type"?: string | null,"extension": string,"id"?: string,"is_primary"?: boolean,"original_filename": string,"product_id": string,"rejected_reason"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"scanned_at"?: string | null,"sha256"?: string | null,"signer_name"?: string | null,"size_bytes"?: number | null,"storage_bucket"?: string,"storage_key": string,"updated_at"?: string,"uploader_id": string,"version_id": string
                  }
                  Update: {
                    "apk_cert_sha256"?: string | null,"apk_package"?: string | null,"approval_source"?: string | null,"approval_status"?: Database["public"]['Enums']["file_approval"],"approved_at"?: string | null,"created_at"?: string,"declared_size"?: number,"detected_type"?: string | null,"extension"?: string,"id"?: string,"is_primary"?: boolean,"original_filename"?: string,"product_id"?: string,"rejected_reason"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"scanned_at"?: string | null,"sha256"?: string | null,"signer_name"?: string | null,"size_bytes"?: number | null,"storage_bucket"?: string,"storage_key"?: string,"updated_at"?: string,"uploader_id"?: string,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_files_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_files_uploader_id_fkey"
      columns: ["uploader_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_files_uploader_id_fkey"
      columns: ["uploader_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_files_version_id_fkey"
      columns: ["version_id"]
isOneToOne: false
      referencedRelation: "product_versions"
      referencedColumns: ["id"]
    }
                  ]
                },"product_media": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"position": number,"product_id": string,"storage_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"position"?: number,"product_id": string,"storage_key": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"position"?: number,"product_id"?: string,"storage_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_media_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_tags": {
                  Row: {
                    "product_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "product_id": string,"tag_id": string
                  }
                  Update: {
                    "product_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_tags_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"product_versions": {
                  Row: {
                    "created_at": string,"id": string,"product_id": string,"published_at": string | null,"release_notes": string,"status": Database["public"]['Enums']["version_status"],"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"product_id": string,"published_at"?: string | null,"release_notes"?: string,"status"?: Database["public"]['Enums']["version_status"],"version": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"product_id"?: string,"published_at"?: string | null,"release_notes"?: string,"status"?: Database["public"]['Enums']["version_status"],"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_versions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "bookmark_count": number,"build_method": Database["public"]['Enums']["build_method"] | null,"category_id": string | null,"copyright_owner": string | null,"created_at": string,"description": string,"download_count": number,"glyph": string,"hue": number,"id": string,"is_free": boolean,"is_open_source": boolean,"kinds": (string)[],"license_type": Database["public"]['Enums']["license_type"] | null,"moderation_note": string | null,"owner_id": string,"permissions": (string)[],"platforms": (string)[],"published_at": string | null,"rating_avg": number,"repo_url": string | null,"review_count": number,"rights_confirmed_at": string | null,"search_vector": unknown,"shared_prompt": string | null,"slug": string,"status": Database["public"]['Enums']["product_status"],"tag_list": (string)[],"tagline": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bookmark_count"?: number,"build_method"?: Database["public"]['Enums']["build_method"] | null,"category_id"?: string | null,"copyright_owner"?: string | null,"created_at"?: string,"description"?: string,"download_count"?: number,"glyph"?: string,"hue"?: number,"id"?: string,"is_free"?: boolean,"is_open_source"?: boolean,"kinds"?: (string)[],"license_type"?: Database["public"]['Enums']["license_type"] | null,"moderation_note"?: string | null,"owner_id": string,"permissions"?: (string)[],"platforms"?: (string)[],"published_at"?: string | null,"rating_avg"?: number,"repo_url"?: string | null,"review_count"?: number,"rights_confirmed_at"?: string | null,"search_vector"?: unknown,"shared_prompt"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"tag_list"?: (string)[],"tagline"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "bookmark_count"?: number,"build_method"?: Database["public"]['Enums']["build_method"] | null,"category_id"?: string | null,"copyright_owner"?: string | null,"created_at"?: string,"description"?: string,"download_count"?: number,"glyph"?: string,"hue"?: number,"id"?: string,"is_free"?: boolean,"is_open_source"?: boolean,"kinds"?: (string)[],"license_type"?: Database["public"]['Enums']["license_type"] | null,"moderation_note"?: string | null,"owner_id"?: string,"permissions"?: (string)[],"platforms"?: (string)[],"published_at"?: string | null,"rating_avg"?: number,"repo_url"?: string | null,"review_count"?: number,"rights_confirmed_at"?: string | null,"search_vector"?: unknown,"shared_prompt"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"tag_list"?: (string)[],"tagline"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_key": string | null,"bio": string | null,"created_at": string,"display_name": string,"id": string,"is_suspended": boolean,"is_verified_maker": boolean,"karma": number,"location_text": string | null,"skills": (string)[],"support_url": string | null,"trust_level": Database["public"]['Enums']["trust_level"],"updated_at": string,"username": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_key"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"id": string,"is_suspended"?: boolean,"is_verified_maker"?: boolean,"karma"?: number,"location_text"?: string | null,"skills"?: (string)[],"support_url"?: string | null,"trust_level"?: Database["public"]['Enums']["trust_level"],"updated_at"?: string,"username": string,"website_url"?: string | null
                  }
                  Update: {
                    "avatar_key"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"is_suspended"?: boolean,"is_verified_maker"?: boolean,"karma"?: number,"location_text"?: string | null,"skills"?: (string)[],"support_url"?: string | null,"trust_level"?: Database["public"]['Enums']["trust_level"],"updated_at"?: string,"username"?: string,"website_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"review_helpful_votes": {
                  Row: {
                    "created_at": string,"review_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"review_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"review_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_helpful_votes_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_helpful_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_helpful_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"helpful_count": number,"id": string,"product_id": string,"rating": number,"status": Database["public"]['Enums']["review_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body"?: string,"created_at"?: string,"helpful_count"?: number,"id"?: string,"product_id": string,"rating": number,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"helpful_count"?: number,"id"?: string,"product_id"?: string,"rating"?: number,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"scan_jobs": {
                  Row: {
                    "attempts": number,"created_at": string,"file_id": string,"id": string,"last_error": string | null,"locked_at": string | null,"locked_by": string | null,"next_attempt_at": string,"status": Database["public"]['Enums']["job_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"file_id": string,"id"?: string,"last_error"?: string | null,"locked_at"?: string | null,"locked_by"?: string | null,"next_attempt_at"?: string,"status"?: Database["public"]['Enums']["job_status"]
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"file_id"?: string,"id"?: string,"last_error"?: string | null,"locked_at"?: string | null,"locked_by"?: string | null,"next_attempt_at"?: string,"status"?: Database["public"]['Enums']["job_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "scan_jobs_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "product_files"
      referencedColumns: ["id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"id": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "profile_stats": {
                  Row: {
                    "followers": number | null,"id": string,"published": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "followers"?: never,"id"?: string | null,"published"?: never
                         }
                        Update: {
                           "followers"?: never,"id"?: string | null,"published"?: never
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "admin_set_role":
{ Args: { "grant_role": boolean,"target": string,"target_role": Database["public"]['Enums']["app_role"] }; Returns: undefined
                           },
"admin_update_setting":
{ Args: { "new_value": Json,"setting_key": string }; Returns: undefined
                           },
"am_i_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"begin_file_upload":
{ Args: { "file_name": string,"file_size": number,"pid": string }; Returns: {
              "file_id": string,"storage_key": string
            }[]
                           },
"claim_scan_job":
{ Args: { "worker": string }; Returns: {
              "attempts": number,"declared_size": number,"extension": string,"file_id": string,"job_id": string,"kinds": (string)[],"product_id": string,"storage_key": string
            }[]
                           },
"complete_scan":
{ Args: { "apk_cert"?: string,"apk_pkg"?: string,"fid": string,"file_type": string,"job": string,"measured_size": number,"overall": Database["public"]['Enums']["scan_verdict"],"results": Json,"sha": string,"signer"?: string }; Returns: string
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"fail_scan_job":
{ Args: { "err": string,"job": string }; Returns: undefined
                           },
"finish_file_upload":
{ Args: { "fid": string }; Returns: undefined
                           },
"moderate_file":
{ Args: { "decision": string,"fid": string,"note"?: string }; Returns: string
                           },
"moderate_product":
{ Args: { "decision": string,"note"?: string,"pid": string }; Returns: Database["public"]['Enums']["product_status"]
                           },
"moderator_promote_file":
{ Args: { "fid": string }; Returns: undefined
                           },
"promote_file":
{ Args: { "fid": string }; Returns: undefined
                           },
"purge_old_download_rows":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"record_download":
{ Args: { "fid": string,"sig": string,"ts": number,"visitor_hash": string }; Returns: {
              "original_filename": string,"storage_key": string
            }[]
                           },
"remove_my_file":
{ Args: { "fid": string }; Returns: string
                           },
"search_products":
{ Args: { "kind"?: string,"lim"?: number,"off"?: number,"platform"?: string,"q"?: string,"sort"?: string }; Returns: {
              "bookmark_count": number,
"build_method": Database["public"]['Enums']["build_method"] | null,
"category_id": string | null,
"copyright_owner": string | null,
"created_at": string,
"description": string,
"download_count": number,
"glyph": string,
"hue": number,
"id": string,
"is_free": boolean,
"is_open_source": boolean,
"kinds": (string)[],
"license_type": Database["public"]['Enums']["license_type"] | null,
"moderation_note": string | null,
"owner_id": string,
"permissions": (string)[],
"platforms": (string)[],
"published_at": string | null,
"rating_avg": number,
"repo_url": string | null,
"review_count": number,
"rights_confirmed_at": string | null,
"search_vector": unknown,
"shared_prompt": string | null,
"slug": string,
"status": Database["public"]['Enums']["product_status"],
"tag_list": (string)[],
"tagline": string,
"title": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "products"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_product_tags":
{ Args: { "pid": string,"tag_names": (string)[] }; Returns: undefined
                           },
"submit_product":
{ Args: { "confirm_rights": boolean,"pid": string }; Returns: Database["public"]['Enums']["product_status"]
                           }
          }
          Enums: {
            "app_role": "moderator"|"admin","build_method": "hand_coded"|"ai_assisted"|"mostly_ai","file_approval": "pending"|"approved"|"rejected","job_status": "queued"|"running"|"done"|"failed","license_type": "MIT"|"Apache-2.0"|"GPL-3.0"|"freeware_personal"|"freeware_commercial"|"custom","link_kind": "github_releases"|"google_play"|"microsoft_store"|"app_store"|"testflight"|"chrome_web_store"|"firefox_addons"|"edge_addons"|"website"|"other","product_status": "draft"|"submitted"|"scanning"|"in_review"|"published"|"needs_changes"|"rejected"|"suspended"|"archived","review_status": "visible"|"hidden","scan_status": "uploading"|"queued"|"scanning"|"clean"|"suspicious"|"malicious"|"error","scan_verdict": "clean"|"suspicious"|"malicious"|"error"|"skipped","trust_level": "new"|"contributor"|"trusted"|"verified","version_status": "draft"|"in_review"|"published"|"rejected"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["moderator", "admin"],"build_method": ["hand_coded", "ai_assisted", "mostly_ai"],"file_approval": ["pending", "approved", "rejected"],"job_status": ["queued", "running", "done", "failed"],"license_type": ["MIT", "Apache-2.0", "GPL-3.0", "freeware_personal", "freeware_commercial", "custom"],"link_kind": ["github_releases", "google_play", "microsoft_store", "app_store", "testflight", "chrome_web_store", "firefox_addons", "edge_addons", "website", "other"],"product_status": ["draft", "submitted", "scanning", "in_review", "published", "needs_changes", "rejected", "suspended", "archived"],"review_status": ["visible", "hidden"],"scan_status": ["uploading", "queued", "scanning", "clean", "suspicious", "malicious", "error"],"scan_verdict": ["clean", "suspicious", "malicious", "error", "skipped"],"trust_level": ["new", "contributor", "trusted", "verified"],"version_status": ["draft", "in_review", "published", "rejected"]
          }
        }
} as const
