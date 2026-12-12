#!/usr/bin/env perl
use strict;
use warnings;
use IO::Socket::INET;
use File::Spec;
use Cwd qw(abs_path);

my $port = $ENV{PORT} || $ARGV[0] || 8080;
my $root = $ENV{ROOT} || $ARGV[1] || 'app/src/main/assets';

# Resolve root relative to project root (script's parent/..)
my $script_dir = $0;
$script_dir =~ s{[^/]+$}{};
$script_dir = '.' if $script_dir eq '';
my $project_root = abs_path(File::Spec->catdir($script_dir, '..')) || '.';
my $abs_root = abs_path(File::Spec->catdir($project_root, $root));
die "Root no encontrado: $root\n" unless defined $abs_root && -d $abs_root;

my $server = IO::Socket::INET->new(
    LocalAddr => '0.0.0.0',
    LocalPort => $port,
    Proto     => 'tcp',
    Listen    => 20,
    ReuseAddr => 1,
) or die "No se pudo iniciar servidor en puerto $port: $!\n";

my %mime = (
    html => 'text/html; charset=utf-8',
    css  => 'text/css; charset=utf-8',
    js   => 'application/javascript; charset=utf-8',
    json => 'application/json; charset=utf-8',
    png  => 'image/png',
    jpg  => 'image/jpeg',
    jpeg => 'image/jpeg',
    svg  => 'image/svg+xml',
    ico  => 'image/x-icon',
    txt  => 'text/plain; charset=utf-8',
);

sub content_type {
    my ($path) = @_;
    my ($ext) = $path =~ /\.([a-zA-Z0-9]+)$/;
    $ext = lc($ext || '');
    return $mime{$ext} || 'application/octet-stream';
}

sub send_response {
    my ($client, $code, $status, $type, $body) = @_;
    my $len = length($body);
    my $resp = "HTTP/1.1 $code $status\r\n";
    $resp .= "Content-Type: $type\r\n";
    $resp .= "Content-Length: $len\r\n";
    $resp .= "Connection: close\r\n";
    $resp .= "Cache-Control: no-store\r\n";
    $resp .= "\r\n";
    $resp .= $body;
    print $client $resp;
}

sub read_file {
    my ($path) = @_;
    open my $fh, '<', $path or return undef;
    binmode $fh;
    local $/;
    my $data = <$fh>;
    close $fh;
    return $data;
}

# Best-effort local IP for display
my $local_ip = '127.0.0.1';
my $ip_out = `hostname -I 2>/dev/null`;
if ($ip_out) {
    my @ips = grep { $_ && $_ ne '127.0.0.1' } split(/\s+/, $ip_out);
    $local_ip = $ips[0] if @ips;
}

print "TiraDados - servidor local (Fase 1)\n";
print "Root: $abs_root\n";
print "Escuchando en: http://0.0.0.0:$port\n";
print "Acceso local:  http://127.0.0.1:$port\n";
print "Acceso LAN:    http://$local_ip:$port\n";
print "Presiona Ctrl+C para detener.\n\n";

$SIG{CHLD} = 'IGNORE';

while (1) {
    my $client = $server->accept();
    next unless $client;
    my $pid = fork();
    if (!defined $pid) {
        close $client;
        next;
    }
    if ($pid) {
        close $client;
        next;
    }
    # child
    close $server;
    eval {
        local $SIG{ALRM} = sub { die "timeout\n" };
        alarm(10);
        my $req = '';
        while ($req !~ /\r\n\r\n/) {
            my $buf;
            my $n = sysread($client, $buf, 8192);
            last if !defined($n) || $n == 0;
            $req .= $buf;
            last if length($req) > 16384;
        }
        alarm(0);

        my ($method, $target) = $req =~ m{^([A-Z]+)\s+(\S+)\s+HTTP/};
        $method ||= 'GET';
        $target ||= '/';
        $target =~ s/\?.*$//;
        $target =~ s/#.*$//;
        # URL decode minimal (%20 and basic)
        $target =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/eg;

        if ($method ne 'GET' && $method ne 'HEAD') {
            send_response($client, 405, 'Method Not Allowed', 'text/plain; charset=utf-8', 'Method Not Allowed');
            exit(0);
        }

        my $rel = $target;
        $rel = '/index.html' if $rel eq '/';
        $rel =~ s{^/+}{};
        # prevent traversal
        if ($rel =~ /\.\./) {
            send_response($client, 403, 'Forbidden', 'text/plain; charset=utf-8', 'Forbidden');
            exit(0);
        }

        my $path = abs_path(File::Spec->catfile($abs_root, split('/', $rel)));
        if (!defined $path || $path !~ /^\Q$abs_root\E(\/|$)/ || !-f $path) {
            send_response($client, 404, 'Not Found', 'text/plain; charset=utf-8', 'Not Found');
            exit(0);
        }

        my $body = read_file($path);
        if (!defined $body) {
            send_response($client, 500, 'Internal Server Error', 'text/plain; charset=utf-8', 'Error leyendo archivo');
            exit(0);
        }
        my $type = content_type($path);
        if ($method eq 'HEAD') {
            my $resp = "HTTP/1.1 200 OK\r\nContent-Type: $type\r\nContent-Length: " . length($body) . "\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n";
            print $client $resp;
        } else {
            send_response($client, 200, 'OK', $type, $body);
        }
        print scalar(localtime()) . " $method $target -> 200\n";
    };
    if ($@) {
        # ignore errors per-connection
    }
    close $client;
    exit(0);
}
