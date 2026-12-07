import { contentLayouts } from '../transfers/addOptions.js'

// Types and enum values follow the v4.6.7 WebUI, including fields added after the wiki snapshot.
const checkbox = (key, label) => ({ key, label, type: 'checkbox' })
const input = (key, label, type = 'text') => ({ key, label, type })
const number = (key, label, min, max, scale = 1, step = 1) => ({ key, label, type: 'number', min, max, scale, step })
const select = (key, label, choices) => ({ key, label, type: 'select', choices })
const values = (...labels) => labels.map((label, index) => [index, label])
const literalChoices = (...values) => values.map((value) => [value])
const lines = (key, label) => input(key, label, 'textarea')
const secret = (key, label) => input(key, label, 'password')
const rateValues = [50, 100, 250, 500, 1000, 2500, 5000, 10000]
const temporaryRateValues = [10, ...rateValues]
const rate = (key, label, suggestions = rateValues) => ({ ...number(key, label, 0, undefined, 1024), suggestions })
const connectionLimit = (key, label, defaultLimit) => ({
  key, label, type: 'connection-limit', defaultLimit, min: 1, max: 2147483647,
})

export const settings = {
  behavior: {
    logging: [checkbox('file_log_enabled', 'settings.fields.file_log_enabled'), input('file_log_path', 'settings.fields.file_log_path'),
      checkbox('file_log_backup_enabled', 'settings.fields.file_log_backup_enabled'), number('file_log_max_size', 'settings.fields.file_log_max_size', 1),
      checkbox('file_log_delete_old', 'settings.fields.file_log_delete_old'), number('file_log_age', 'settings.fields.file_log_age', 1),
      select('file_log_age_type', 'settings.fields.file_log_age_type', values('transfers.days', 'settings.months', 'settings.years')), checkbox('performance_warning', 'settings.fields.performance_warning')],
  },
  downloads: {
    addTorrent: [select('torrent_content_layout', 'transfers.contentLayout', contentLayouts),
      select('torrent_stop_condition', 'transfers.stopCondition', [['None', 'common.none'], ['MetadataReceived', 'transfers.metadataReceived'], ['FilesChecked', 'settings.filesChecked']]),
      checkbox('add_to_top_of_queue', 'settings.addToTopOfQueue'), checkbox('start_paused_enabled', 'settings.fields.start_paused_enabled'), checkbox('preallocate_all', 'settings.fields.preallocate_all'),
      checkbox('auto_delete_mode', 'settings.fields.auto_delete_mode'), checkbox('incomplete_files_ext', 'settings.fields.incomplete_files_ext')],
    paths: [input('save_path', 'settings.fields.save_path'), input('temp_path', 'transfers.incompletePath'), checkbox('temp_path_enabled', 'settings.fields.temp_path_enabled'),
      checkbox('auto_tmm_enabled', 'settings.fields.auto_tmm_enabled'), checkbox('torrent_changed_tmm_enabled', 'settings.fields.torrent_changed_tmm_enabled'),
      checkbox('save_path_changed_tmm_enabled', 'settings.fields.save_path_changed_tmm_enabled'), checkbox('category_changed_tmm_enabled', 'settings.fields.category_changed_tmm_enabled'),
      checkbox('use_subcategories', 'settings.fields.use_subcategories'), input('export_dir', 'settings.fields.export_dir'), input('export_dir_fin', 'settings.fields.export_dir_fin')],
    watchedFolders: [input('scan_dirs', 'settings.fields.scan_dirs', 'watched-folders')],
    excludedFileNames: [checkbox('excluded_file_names_enabled', 'settings.fields.excluded_file_names_enabled'), lines('excluded_file_names', 'settings.fields.excluded_file_names')],
    notifications: [checkbox('mail_notification_enabled', 'settings.fields.mail_notification_enabled'), input('mail_notification_sender', 'settings.fields.mail_notification_sender'),
      input('mail_notification_email', 'settings.fields.mail_notification_email'), input('mail_notification_smtp', 'settings.fields.mail_notification_smtp'), checkbox('mail_notification_ssl_enabled', 'settings.fields.mail_notification_ssl_enabled'),
      checkbox('mail_notification_auth_enabled', 'settings.fields.mail_notification_auth_enabled'), input('mail_notification_username', 'settings.fields.mail_notification_username'), secret('mail_notification_password', 'settings.fields.mail_notification_password')],
    externalPrograms: [checkbox('autorun_on_torrent_added_enabled', 'settings.fields.autorun_on_torrent_added_enabled'), input('autorun_on_torrent_added_program', 'settings.fields.autorun_on_torrent_added_program'),
      checkbox('autorun_enabled', 'settings.fields.autorun_enabled'), input('autorun_program', 'settings.fields.autorun_program')],
  },
  connection: {
    listening: [select('bittorrent_protocol', 'settings.fields.bittorrent_protocol', values('settings.tcpAndTp', 'settings.tcp', 'settings.utp')),
      number('listen_port', 'settings.fields.listen_port', 0, 65535), checkbox('upnp', 'settings.fields.upnp')],
    connectionLimits: [
      connectionLimit('max_connec', 'settings.fields.max_connec', 500),
      connectionLimit('max_connec_per_torrent', 'settings.fields.max_connec_per_torrent', 100),
      connectionLimit('max_uploads', 'settings.fields.max_uploads', 8),
      connectionLimit('max_uploads_per_torrent', 'settings.fields.max_uploads_per_torrent', 4),
    ],
    i2p: [checkbox('i2p_enabled', 'settings.fields.i2p_enabled'), input('i2p_address', 'settings.fields.i2p_address'), number('i2p_port', 'settings.fields.i2p_port', 0, 65535), checkbox('i2p_mixed_mode', 'settings.fields.i2p_mixed_mode')],
    proxy: [select('proxy_type', 'settings.fields.proxy_type', [['None', 'common.none'], ...literalChoices('SOCKS4', 'SOCKS5', 'HTTP')]), input('proxy_ip', 'settings.fields.proxy_ip'),
      number('proxy_port', 'settings.fields.proxy_port', 0, 65535), checkbox('proxy_auth_enabled', 'settings.fields.proxy_auth_enabled'), input('proxy_username', 'auth.username'), secret('proxy_password', 'auth.password'),
      checkbox('proxy_hostname_lookup', 'settings.fields.proxy_hostname_lookup'), checkbox('proxy_bittorrent', 'settings.fields.proxy_bittorrent'), checkbox('proxy_peer_connections', 'settings.fields.proxy_peer_connections'),
      checkbox('proxy_rss', 'settings.fields.proxy_rss'), checkbox('proxy_misc', 'settings.fields.proxy_misc')],
    ipFiltering: [checkbox('ip_filter_enabled', 'settings.fields.ip_filter_enabled'), input('ip_filter_path', 'settings.fields.ip_filter_path'), checkbox('ip_filter_trackers', 'settings.fields.ip_filter_trackers'), lines('banned_IPs', 'settings.fields.banned_IPs')],
  },
  speed: {
    limits: [rate('dl_limit', 'settings.fields.dl_limit'), rate('up_limit', 'settings.fields.up_limit'),
      rate('alt_dl_limit', 'settings.fields.alt_dl_limit', temporaryRateValues), rate('alt_up_limit', 'settings.fields.alt_up_limit', temporaryRateValues),
      checkbox('limit_utp_rate', 'settings.fields.limit_utp_rate'), checkbox('limit_tcp_overhead', 'settings.fields.limit_tcp_overhead'), checkbox('limit_lan_peers', 'settings.fields.limit_lan_peers')],
    alternativeSchedule: [checkbox('scheduler_enabled', 'settings.fields.scheduler_enabled'),
      number('schedule_from_hour', 'settings.fields.schedule_from_hour', 0, 23), number('schedule_from_min', 'settings.fields.schedule_from_min', 0, 59),
      number('schedule_to_hour', 'settings.fields.schedule_to_hour', 0, 23), number('schedule_to_min', 'settings.fields.schedule_to_min', 0, 59),
      select('scheduler_days', 'settings.fields.scheduler_days', values('settings.everyDay', 'settings.weekdays', 'settings.weekends', 'settings.monday', 'settings.tuesday', 'settings.wednesday', 'settings.thursday', 'settings.friday', 'settings.saturday', 'settings.sunday'))],
  },
  bittorrent: {
    privacy: [checkbox('dht', 'settings.fields.dht'), checkbox('pex', 'settings.fields.pex'), checkbox('lsd', 'settings.fields.lsd'),
      select('encryption', 'settings.fields.encryption', values('settings.allowEncryption', 'settings.requireEncryption', 'settings.disableEncryption')), checkbox('anonymous_mode', 'settings.fields.anonymous_mode')],
    queue: [checkbox('queueing_enabled', 'settings.fields.queueing_enabled'), number('max_active_downloads', 'settings.fields.max_active_downloads', -1),
      number('max_active_uploads', 'settings.fields.max_active_uploads', -1), number('max_active_torrents', 'settings.fields.max_active_torrents', -1),
      number('max_active_checking_torrents', 'settings.fields.max_active_checking_torrents', -1), checkbox('dont_count_slow_torrents', 'settings.fields.dont_count_slow_torrents'),
      number('slow_torrent_dl_rate_threshold', 'settings.fields.slow_torrent_dl_rate_threshold', 1),
      number('slow_torrent_ul_rate_threshold', 'settings.fields.slow_torrent_ul_rate_threshold', 1), number('slow_torrent_inactive_timer', 'settings.fields.slow_torrent_inactive_timer', 1)],
    shareLimits: [checkbox('max_ratio_enabled', 'settings.fields.max_ratio_enabled'), number('max_ratio', 'transfers.shareRatioLimit', 0, undefined, 1, 'any'),
      checkbox('max_seeding_time_enabled', 'settings.fields.max_seeding_time_enabled'), number('max_seeding_time', 'settings.fields.max_seeding_time', 0, 525600),
      checkbox('max_inactive_seeding_time_enabled', 'settings.fields.max_inactive_seeding_time_enabled'), number('max_inactive_seeding_time', 'settings.fields.max_inactive_seeding_time', 0, 525600),
      select('max_ratio_act', 'settings.fields.max_ratio_act', values('transfers.pause', 'transfers.removeTransfers', 'transfers.superSeeding', 'settings.removeTorrentAndData'))],
    tracker: [checkbox('add_trackers_enabled', 'settings.fields.add_trackers_enabled'), lines('add_trackers', 'settings.fields.add_trackers')],
  },
  rss: {
    feeds: [checkbox('rss_processing_enabled', 'settings.fields.rss_processing_enabled'), number('rss_refresh_interval', 'settings.fields.rss_refresh_interval', 1), number('rss_max_articles_per_feed', 'settings.fields.rss_max_articles_per_feed', 1)],
    autoDownload: [checkbox('rss_auto_downloading_enabled', 'settings.fields.rss_auto_downloading_enabled'), checkbox('rss_download_repack_proper_episodes', 'settings.fields.rss_download_repack_proper_episodes'), lines('rss_smart_episode_filters', 'settings.fields.rss_smart_episode_filters')],
  },
  webUi: {
    access: [input('web_ui_address', 'settings.fields.web_ui_address'), number('web_ui_port', 'settings.fields.web_ui_port', 1, 65535), lines('web_ui_domain_list', 'settings.fields.web_ui_domain_list'),
      checkbox('web_ui_upnp', 'settings.fields.web_ui_upnp'), checkbox('use_https', 'settings.fields.use_https'),
      input('web_ui_https_cert_path', 'settings.fields.web_ui_https_cert_path'), input('web_ui_https_key_path', 'settings.fields.web_ui_https_key_path')],
    login: [input('web_ui_username', 'auth.username'), secret('web_ui_password', 'settings.fields.web_ui_password'), checkbox('bypass_local_auth', 'settings.fields.bypass_local_auth'),
      checkbox('bypass_auth_subnet_whitelist_enabled', 'settings.fields.bypass_auth_subnet_whitelist_enabled'), lines('bypass_auth_subnet_whitelist', 'settings.fields.bypass_auth_subnet_whitelist'),
      number('web_ui_max_auth_fail_count', 'settings.fields.web_ui_max_auth_fail_count', 0), number('web_ui_ban_duration', 'settings.fields.web_ui_ban_duration', 0),
      number('web_ui_session_timeout', 'settings.fields.web_ui_session_timeout', 0)],
    alternateInterface: [checkbox('alternative_webui_enabled', 'settings.fields.alternative_webui_enabled'), input('alternative_webui_path', 'settings.fields.alternative_webui_path')],
    security: [checkbox('web_ui_clickjacking_protection_enabled', 'settings.fields.web_ui_clickjacking_protection_enabled'), checkbox('web_ui_csrf_protection_enabled', 'settings.fields.web_ui_csrf_protection_enabled'),
      checkbox('web_ui_secure_cookie_enabled', 'settings.fields.web_ui_secure_cookie_enabled'), checkbox('web_ui_host_header_validation_enabled', 'settings.fields.web_ui_host_header_validation_enabled'),
      checkbox('web_ui_use_custom_http_headers_enabled', 'settings.fields.web_ui_use_custom_http_headers_enabled'), lines('web_ui_custom_http_headers', 'settings.fields.web_ui_custom_http_headers'),
      checkbox('web_ui_reverse_proxy_enabled', 'settings.fields.web_ui_reverse_proxy_enabled'), lines('web_ui_reverse_proxies_list', 'settings.fields.web_ui_reverse_proxies_list')],
    dynamicDns: [checkbox('dyndns_enabled', 'settings.fields.dyndns_enabled'), select('dyndns_service', 'settings.fields.dyndns_service', values('settings.dynDns', 'settings.noIp')),
      input('dyndns_domain', 'settings.fields.dyndns_domain'), input('dyndns_username', 'settings.fields.dyndns_username'), secret('dyndns_password', 'auth.password')],
  },
  advanced: {
    general: [select('resume_data_storage_type', 'settings.fields.resume_data_storage_type', literalChoices('Legacy', 'SQLite')), number('memory_working_set_limit', 'settings.fields.memory_working_set_limit', 0),
      input('current_network_interface', 'settings.fields.current_network_interface'), input('current_interface_address', 'settings.fields.current_interface_address'),
      number('save_resume_data_interval', 'settings.fields.save_resume_data_interval', 0), number('torrent_file_size_limit', 'settings.fields.torrent_file_size_limit', 0, undefined, 1048576),
      checkbox('recheck_completed_torrents', 'settings.fields.recheck_completed_torrents'), number('refresh_interval', 'settings.fields.refresh_interval', 100),
      checkbox('resolve_peer_countries', 'settings.fields.resolve_peer_countries'), checkbox('reannounce_when_address_changed', 'settings.fields.reannounce_when_address_changed'),
      number('bdecode_depth_limit', 'settings.fields.bdecode_depth_limit', 0), number('bdecode_token_limit', 'settings.fields.bdecode_token_limit', 0)],
    disk: [number('async_io_threads', 'settings.fields.async_io_threads'), number('hashing_threads', 'settings.fields.hashing_threads'), number('file_pool_size', 'settings.fields.file_pool_size'),
      number('checking_memory_use', 'settings.fields.checking_memory_use'), number('disk_cache', 'settings.fields.disk_cache'), number('disk_cache_ttl', 'settings.fields.disk_cache_ttl'),
      number('disk_queue_size', 'settings.fields.disk_queue_size', 0, undefined, 1024), select('disk_io_type', 'settings.fields.disk_io_type', values('settings.default', 'settings.memoryMapped', 'settings.posix')),
      select('disk_io_read_mode', 'settings.fields.disk_io_read_mode', values('settings.disableOsCache', 'settings.useOsCache')), select('disk_io_write_mode', 'settings.fields.disk_io_write_mode', values('settings.disableOsCache', 'settings.useOsCache', 'settings.writeThrough')),
      checkbox('enable_coalesce_read_write', 'settings.fields.enable_coalesce_read_write'), checkbox('enable_piece_extent_affinity', 'settings.fields.enable_piece_extent_affinity'), checkbox('enable_upload_suggestions', 'settings.fields.enable_upload_suggestions')],
    network: [number('send_buffer_watermark', 'settings.fields.send_buffer_watermark'), number('send_buffer_low_watermark', 'settings.fields.send_buffer_low_watermark'),
      number('send_buffer_watermark_factor', 'settings.fields.send_buffer_watermark_factor'), number('connection_speed', 'settings.fields.connection_speed'),
      number('socket_send_buffer_size', 'settings.fields.socket_send_buffer_size', 0, undefined, 1024), number('socket_receive_buffer_size', 'settings.fields.socket_receive_buffer_size', 0, undefined, 1024),
      number('socket_backlog_size', 'settings.fields.socket_backlog_size'), number('outgoing_ports_min', 'settings.fields.outgoing_ports_min', 0, 65535), number('outgoing_ports_max', 'settings.fields.outgoing_ports_max', 0, 65535),
      number('upnp_lease_duration', 'settings.fields.upnp_lease_duration'), number('peer_tos', 'settings.fields.peer_tos'), select('utp_tcp_mixed_mode', 'settings.fields.utp_tcp_mixed_mode', values('settings.preferTcp', 'settings.proportionalToPeers')),
      checkbox('idn_support_enabled', 'settings.fields.idn_support_enabled'), checkbox('enable_multi_connections_from_same_ip', 'settings.fields.enable_multi_connections_from_same_ip'),
      checkbox('validate_https_tracker_certificate', 'settings.fields.validate_https_tracker_certificate'), checkbox('ssrf_mitigation', 'settings.fields.ssrf_mitigation'),
      checkbox('block_peers_on_privileged_ports', 'settings.fields.block_peers_on_privileged_ports')],
    trackersAndPeers: [checkbox('enable_embedded_tracker', 'settings.fields.enable_embedded_tracker'), number('embedded_tracker_port', 'settings.fields.embedded_tracker_port', 1, 65535),
      checkbox('embedded_tracker_port_forwarding', 'settings.fields.embedded_tracker_port_forwarding'), select('upload_slots_behavior', 'settings.fields.upload_slots_behavior', values('settings.fixedSlots', 'settings.basedOnUploadRate')),
      select('upload_choking_algorithm', 'settings.fields.upload_choking_algorithm', values('settings.roundRobin', 'settings.prioritizeFasterUploads', 'settings.antiLeech')), checkbox('announce_to_all_trackers', 'settings.fields.announce_to_all_trackers'),
      checkbox('announce_to_all_tiers', 'settings.fields.announce_to_all_tiers'), input('announce_ip', 'settings.fields.announce_ip'),
      number('max_concurrent_http_announces', 'settings.fields.max_concurrent_http_announces'), number('stop_tracker_timeout', 'settings.fields.stop_tracker_timeout'),
      number('peer_turnover', 'settings.fields.peer_turnover', 0, 100), number('peer_turnover_cutoff', 'settings.fields.peer_turnover_cutoff', 0, 100), number('peer_turnover_interval', 'settings.fields.peer_turnover_interval'),
      number('request_queue_size', 'settings.fields.request_queue_size'), number('i2p_inbound_quantity', 'settings.fields.i2p_inbound_quantity'),
      number('i2p_outbound_quantity', 'settings.fields.i2p_outbound_quantity'), number('i2p_inbound_length', 'settings.fields.i2p_inbound_length'), number('i2p_outbound_length', 'settings.fields.i2p_outbound_length')],
  },
}

export const confirmedSettings = new Set([
  'web_ui_port', 'web_ui_address', 'web_ui_username', 'web_ui_password', 'use_https',
  'web_ui_https_cert_path', 'web_ui_https_key_path', 'alternative_webui_enabled',
  'alternative_webui_path', 'web_ui_secure_cookie_enabled', 'web_ui_domain_list',
  'web_ui_host_header_validation_enabled', 'web_ui_csrf_protection_enabled', 'web_ui_reverse_proxy_enabled',
  'bypass_local_auth', 'bypass_auth_subnet_whitelist_enabled', 'bypass_auth_subnet_whitelist',
  'max_ratio_act', 'autorun_enabled', 'autorun_program', 'autorun_on_torrent_added_enabled', 'autorun_on_torrent_added_program',
])
