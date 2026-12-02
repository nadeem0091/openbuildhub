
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
                },"comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"idea_id": string | null,"product_id": string | null,"status": Database["public"]['Enums']["review_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"idea_id"?: string | null,"product_id"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"idea_id"?: string | null,"product_id"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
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
                },"idea_proposals": {
                  Row: {
                    "approach": string,"created_at": string,"estimate": string,"id": string,"idea_id": string,"maker_id": string,"past_work_url": string | null,"stack": string,"status": Database["public"]['Enums']["proposal_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approach": string,"created_at"?: string,"estimate": string,"id"?: string,"idea_id": string,"maker_id": string,"past_work_url"?: string | null,"stack": string,"status"?: Database["public"]['Enums']["proposal_status"],"updated_at"?: string
                  }
                  Update: {
                    "approach"?: string,"created_at"?: string,"estimate"?: string,"id"?: string,"idea_id"?: string,"maker_id"?: string,"past_work_url"?: string | null,"stack"?: string,"status"?: Database["public"]['Enums']["proposal_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "idea_proposals_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_proposals_maker_id_fkey"
      columns: ["maker_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_proposals_maker_id_fkey"
      columns: ["maker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"idea_solutions": {
                  Row: {
                    "added_by": string,"created_at": string,"idea_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by": string,"created_at"?: string,"idea_id": string,"product_id": string
                  }
                  Update: {
                    "added_by"?: string,"created_at"?: string,"idea_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "idea_solutions_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_solutions_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_solutions_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_solutions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"idea_updates": {
                  Row: {
                    "author_id": string,"beta_url": string | null,"body": string,"created_at": string,"id": string,"idea_id": string,"is_hidden": boolean,"progress": number
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"beta_url"?: string | null,"body": string,"created_at"?: string,"id"?: string,"idea_id": string,"is_hidden"?: boolean,"progress": number
                  }
                  Update: {
                    "author_id"?: string,"beta_url"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"idea_id"?: string,"is_hidden"?: boolean,"progress"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "idea_updates_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_updates_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_updates_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    }
                  ]
                },"idea_votes": {
                  Row: {
                    "created_at": string,"idea_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"idea_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"idea_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "idea_votes_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "idea_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ideas": {
                  Row: {
                    "ai_blueprint": Json | null,"audience": string,"closed_reason": string | null,"comment_count": number,"completed_at": string | null,"completed_product_id": string | null,"created_at": string,"creator_id": string,"id": string,"last_update_at": string | null,"merged_into_id": string | null,"must_have": (string)[],"nice_to_have": (string)[],"platforms": (string)[],"problem": string,"proposal_count": number,"search_vector": unknown,"selected_at": string | null,"selected_proposal_id": string | null,"selection_expires_at": string | null,"slug": string,"status": Database["public"]['Enums']["idea_status"],"title": string,"updated_at": string,"upvote_count": number,"visibility": string,"wants": string,"wants_to_help": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_blueprint"?: Json | null,"audience"?: string,"closed_reason"?: string | null,"comment_count"?: number,"completed_at"?: string | null,"completed_product_id"?: string | null,"created_at"?: string,"creator_id": string,"id"?: string,"last_update_at"?: string | null,"merged_into_id"?: string | null,"must_have": (string)[],"nice_to_have"?: (string)[],"platforms"?: (string)[],"problem": string,"proposal_count"?: number,"search_vector"?: unknown,"selected_at"?: string | null,"selected_proposal_id"?: string | null,"selection_expires_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["idea_status"],"title": string,"updated_at"?: string,"upvote_count"?: number,"visibility"?: string,"wants"?: string,"wants_to_help"?: boolean
                  }
                  Update: {
                    "ai_blueprint"?: Json | null,"audience"?: string,"closed_reason"?: string | null,"comment_count"?: number,"completed_at"?: string | null,"completed_product_id"?: string | null,"created_at"?: string,"creator_id"?: string,"id"?: string,"last_update_at"?: string | null,"merged_into_id"?: string | null,"must_have"?: (string)[],"nice_to_have"?: (string)[],"platforms"?: (string)[],"problem"?: string,"proposal_count"?: number,"search_vector"?: unknown,"selected_at"?: string | null,"selected_proposal_id"?: string | null,"selection_expires_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["idea_status"],"title"?: string,"updated_at"?: string,"upvote_count"?: number,"visibility"?: string,"wants"?: string,"wants_to_help"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "ideas_completed_product_id_fkey"
      columns: ["completed_product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ideas_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ideas_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ideas_merged_into_id_fkey"
      columns: ["merged_into_id"]
isOneToOne: false
      referencedRelation: "ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ideas_selected_proposal_fk"
      columns: ["selected_proposal_id"]
isOneToOne: false
      referencedRelation: "idea_proposals"
      referencedColumns: ["id"]
    }
                  ]
                },"karma_transactions": {
                  Row: {
                    "amount": number,"created_at": string,"id": number,"reason": string,"ref": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: never,"reason": string,"ref"?: string,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: never,"reason"?: string,"ref"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "karma_transactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "karma_transactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"id": string,"read_at": string | null,"recipient_id": string,"type": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"recipient_id": string,"type": string,"url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"recipient_id"?: string,"type"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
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
                    "apk_cert_sha256": string | null,"apk_package": string | null,"approval_source": string | null,"approval_status": Database["public"]['Enums']["file_approval"],"approved_at": string | null,"created_at": string,"declared_size": number,"detected_type": string | null,"extension": string,"id": string,"is_primary": boolean,"original_filename": string,"product_id": string,"quarantined_at": string | null,"rejected_reason": string | null,"scan_status": Database["public"]['Enums']["scan_status"],"scanned_at": string | null,"sha256": string | null,"signer_name": string | null,"size_bytes": number | null,"storage_bucket": string,"storage_key": string,"updated_at": string,"uploader_id": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apk_cert_sha256"?: string | null,"apk_package"?: string | null,"approval_source"?: string | null,"approval_status"?: Database["public"]['Enums']["file_approval"],"approved_at"?: string | null,"created_at"?: string,"declared_size": number,"detected_type"?: string | null,"extension": string,"id"?: string,"is_primary"?: boolean,"original_filename": string,"product_id": string,"quarantined_at"?: string | null,"rejected_reason"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"scanned_at"?: string | null,"sha256"?: string | null,"signer_name"?: string | null,"size_bytes"?: number | null,"storage_bucket"?: string,"storage_key": string,"updated_at"?: string,"uploader_id": string,"version_id": string
                  }
                  Update: {
                    "apk_cert_sha256"?: string | null,"apk_package"?: string | null,"approval_source"?: string | null,"approval_status"?: Database["public"]['Enums']["file_approval"],"approved_at"?: string | null,"created_at"?: string,"declared_size"?: number,"detected_type"?: string | null,"extension"?: string,"id"?: string,"is_primary"?: boolean,"original_filename"?: string,"product_id"?: string,"quarantined_at"?: string | null,"rejected_reason"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"scanned_at"?: string | null,"sha256"?: string | null,"signer_name"?: string | null,"size_bytes"?: number | null,"storage_bucket"?: string,"storage_key"?: string,"updated_at"?: string,"uploader_id"?: string,"version_id"?: string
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
                    "bookmark_count": number,"build_method": Database["public"]['Enums']["build_method"] | null,"category_id": string | null,"copyright_owner": string | null,"created_at": string,"description": string,"download_count": number,"glyph": string,"hue": number,"id": string,"is_free": boolean,"is_open_source": boolean,"kinds": (string)[],"license_type": Database["public"]['Enums']["license_type"] | null,"moderation_note": string | null,"owner_id": string,"permissions": (string)[],"platforms": (string)[],"published_at": string | null,"quarantined_at": string | null,"rating_avg": number,"repo_url": string | null,"review_count": number,"rights_confirmed_at": string | null,"search_vector": unknown,"shared_prompt": string | null,"slug": string,"status": Database["public"]['Enums']["product_status"],"tag_list": (string)[],"tagline": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bookmark_count"?: number,"build_method"?: Database["public"]['Enums']["build_method"] | null,"category_id"?: string | null,"copyright_owner"?: string | null,"created_at"?: string,"description"?: string,"download_count"?: number,"glyph"?: string,"hue"?: number,"id"?: string,"is_free"?: boolean,"is_open_source"?: boolean,"kinds"?: (string)[],"license_type"?: Database["public"]['Enums']["license_type"] | null,"moderation_note"?: string | null,"owner_id": string,"permissions"?: (string)[],"platforms"?: (string)[],"published_at"?: string | null,"quarantined_at"?: string | null,"rating_avg"?: number,"repo_url"?: string | null,"review_count"?: number,"rights_confirmed_at"?: string | null,"search_vector"?: unknown,"shared_prompt"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"tag_list"?: (string)[],"tagline"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "bookmark_count"?: number,"build_method"?: Database["public"]['Enums']["build_method"] | null,"category_id"?: string | null,"copyright_owner"?: string | null,"created_at"?: string,"description"?: string,"download_count"?: number,"glyph"?: string,"hue"?: number,"id"?: string,"is_free"?: boolean,"is_open_source"?: boolean,"kinds"?: (string)[],"license_type"?: Database["public"]['Enums']["license_type"] | null,"moderation_note"?: string | null,"owner_id"?: string,"permissions"?: (string)[],"platforms"?: (string)[],"published_at"?: string | null,"quarantined_at"?: string | null,"rating_avg"?: number,"repo_url"?: string | null,"review_count"?: number,"rights_confirmed_at"?: string | null,"search_vector"?: unknown,"shared_prompt"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"tag_list"?: (string)[],"tagline"?: string,"title"?: string,"updated_at"?: string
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
                },"reports": {
                  Row: {
                    "created_at": string,"details": string,"id": string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["report_status"],"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string,"id"?: string,"reason": Database["public"]['Enums']["report_reason"],"reporter_id": string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id": string,"target_type": string
                  }
                  Update: {
                    "created_at"?: string,"details"?: string,"id"?: string,"reason"?: Database["public"]['Enums']["report_reason"],"reporter_id"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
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
                },"takedown_requests": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"infringing_url": string | null,"kind": string,"name": string,"organisation": string,"resolution": string | null,"resolved_at": string | null,"resolved_by": string | null,"sender_hash": string,"statement": boolean,"status": Database["public"]['Enums']["takedown_status"],"user_id": string | null,"work": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"infringing_url"?: string | null,"kind"?: string,"name": string,"organisation"?: string,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"sender_hash": string,"statement": boolean,"status"?: Database["public"]['Enums']["takedown_status"],"user_id"?: string | null,"work": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"infringing_url"?: string | null,"kind"?: string,"name"?: string,"organisation"?: string,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"sender_hash"?: string,"statement"?: boolean,"status"?: Database["public"]['Enums']["takedown_status"],"user_id"?: string | null,"work"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "takedown_requests_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "takedown_requests_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "takedown_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "takedown_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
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
            "add_idea_solution":
{ Args: { "iid": string,"product": string }; Returns: undefined
                           },
"admin_find_users":
{ Args: { "lim"?: number,"q"?: string }; Returns: {
              "created_at": string,"display_name": string,"id": string,"is_suspended": boolean,"is_verified_maker": boolean,"karma": number,"products": number,"roles": (string)[],"storage_bytes": number,"trust_level": Database["public"]['Enums']["trust_level"],"username": string
            }[]
                           },
"admin_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_set_role":
{ Args: { "grant_role": boolean,"target": string,"target_role": Database["public"]['Enums']["app_role"] }; Returns: undefined
                           },
"admin_set_user":
{ Args: { "note"?: string,"suspend"?: boolean,"target": string,"verify"?: boolean }; Returns: undefined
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
"cancel_idea":
{ Args: { "iid": string }; Returns: undefined
                           },
"claim_scan_job":
{ Args: { "worker": string }; Returns: {
              "attempts": number,"declared_size": number,"extension": string,"file_id": string,"job_id": string,"kinds": (string)[],"product_id": string,"storage_key": string
            }[]
                           },
"complete_idea":
{ Args: { "iid": string,"product": string }; Returns: undefined
                           },
"complete_scan":
{ Args: { "apk_cert"?: string,"apk_pkg"?: string,"fid": string,"file_type": string,"job": string,"measured_size": number,"overall": Database["public"]['Enums']["scan_verdict"],"results": Json,"sha": string,"signer"?: string }; Returns: string
                           },
"create_idea":
{ Args: { "audience": string,"must_have": (string)[],"nice_to_have": (string)[],"platforms": (string)[],"problem": string,"title": string,"visibility"?: string,"wants": string,"wants_to_help": boolean }; Returns: string
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"fail_scan_job":
{ Args: { "err": string,"job": string }; Returns: undefined
                           },
"file_report":
{ Args: { "details"?: string,"reason": Database["public"]['Enums']["report_reason"],"target_id": string,"target_type": string }; Returns: string
                           },
"finish_file_upload":
{ Args: { "fid": string }; Returns: undefined
                           },
"moderate_file":
{ Args: { "decision": string,"fid": string,"note"?: string }; Returns: string
                           },
"moderate_idea":
{ Args: { "decision": string,"iid": string,"into_id"?: string,"reason"?: string }; Returns: undefined
                           },
"moderate_product":
{ Args: { "decision": string,"note"?: string,"pid": string }; Returns: Database["public"]['Enums']["product_status"]
                           },
"moderator_promote_file":
{ Args: { "fid": string }; Returns: undefined
                           },
"post_idea_update":
{ Args: { "beta_url"?: string,"body": string,"iid": string,"progress": number }; Returns: string
                           },
"promote_file":
{ Args: { "fid": string }; Returns: undefined
                           },
"purge_old_download_rows":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"purge_old_takedowns":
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
"resolve_report":
{ Args: { "action"?: string,"decision": string,"note"?: string,"rid": string }; Returns: undefined
                           },
"resolve_takedown":
{ Args: { "decision": string,"note"?: string,"tid": string }; Returns: undefined
                           },
"run_idea_housekeeping":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"run_trust_housekeeping":
{ Args: Record<PropertyKey, never>; Returns: number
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
"quarantined_at": string | null,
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
"select_builder":
{ Args: { "pid": string }; Returns: undefined
                           },
"send_proposal":
{ Args: { "approach": string,"estimate": string,"iid": string,"past_work_url"?: string,"stack": string }; Returns: string
                           },
"set_product_tags":
{ Args: { "pid": string,"tag_names": (string)[] }; Returns: undefined
                           },
"similar_ideas":
{ Args: { "q": string }; Returns: {
              "score": number,"slug": string,"status": Database["public"]['Enums']["idea_status"],"title": string,"upvote_count": number
            }[]
                           },
"submit_product":
{ Args: { "confirm_rights": boolean,"pid": string }; Returns: Database["public"]['Enums']["product_status"]
                           },
"submit_takedown":
{ Args: { "email": string,"infringing_url": string,"kind"?: string,"name": string,"organisation": string,"sender": string,"sig": string,"statement": boolean,"ts": number,"work": string }; Returns: string
                           },
"toggle_idea_vote":
{ Args: { "iid": string }; Returns: {
              "voted": boolean,"votes": number
            }[]
                           },
"withdraw_proposal":
{ Args: { "pid": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_role": "moderator"|"admin","build_method": "hand_coded"|"ai_assisted"|"mostly_ai","file_approval": "pending"|"approved"|"rejected","idea_status": "open"|"receiving_proposals"|"builder_selected"|"in_progress"|"beta"|"completed"|"expired"|"closed"|"cancelled","job_status": "queued"|"running"|"done"|"failed","license_type": "MIT"|"Apache-2.0"|"GPL-3.0"|"freeware_personal"|"freeware_commercial"|"custom","link_kind": "github_releases"|"google_play"|"microsoft_store"|"app_store"|"testflight"|"chrome_web_store"|"firefox_addons"|"edge_addons"|"website"|"other","product_status": "draft"|"submitted"|"scanning"|"in_review"|"published"|"needs_changes"|"rejected"|"suspended"|"archived","proposal_status": "active"|"selected"|"released"|"withdrawn"|"hidden","report_reason": "malware"|"copyright"|"cracked"|"scam"|"spam"|"harassment"|"other","report_status": "open"|"confirmed"|"dismissed","review_status": "visible"|"hidden","scan_status": "uploading"|"queued"|"scanning"|"clean"|"suspicious"|"malicious"|"error","scan_verdict": "clean"|"suspicious"|"malicious"|"error"|"skipped","takedown_status": "open"|"removed"|"rejected","trust_level": "new"|"contributor"|"trusted"|"verified","version_status": "draft"|"in_review"|"published"|"rejected"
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
            "app_role": ["moderator", "admin"],"build_method": ["hand_coded", "ai_assisted", "mostly_ai"],"file_approval": ["pending", "approved", "rejected"],"idea_status": ["open", "receiving_proposals", "builder_selected", "in_progress", "beta", "completed", "expired", "closed", "cancelled"],"job_status": ["queued", "running", "done", "failed"],"license_type": ["MIT", "Apache-2.0", "GPL-3.0", "freeware_personal", "freeware_commercial", "custom"],"link_kind": ["github_releases", "google_play", "microsoft_store", "app_store", "testflight", "chrome_web_store", "firefox_addons", "edge_addons", "website", "other"],"product_status": ["draft", "submitted", "scanning", "in_review", "published", "needs_changes", "rejected", "suspended", "archived"],"proposal_status": ["active", "selected", "released", "withdrawn", "hidden"],"report_reason": ["malware", "copyright", "cracked", "scam", "spam", "harassment", "other"],"report_status": ["open", "confirmed", "dismissed"],"review_status": ["visible", "hidden"],"scan_status": ["uploading", "queued", "scanning", "clean", "suspicious", "malicious", "error"],"scan_verdict": ["clean", "suspicious", "malicious", "error", "skipped"],"takedown_status": ["open", "removed", "rejected"],"trust_level": ["new", "contributor", "trusted", "verified"],"version_status": ["draft", "in_review", "published", "rejected"]
          }
        }
} as const
