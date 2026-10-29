import test from 'node:test';
import assert from 'node:assert/strict';
import {subnet, fragment, stats, arpScenario, filterPackets, ipToNumber, numberToIp, parsePrefix} from '../src/engine.js';

test('IPv4 conversion preserves the full unsigned range', () => {
  for (const ip of ['0.0.0.0', '1.2.3.4', '127.255.0.1', '192.168.10.255', '255.255.255.255']) assert.equal(numberToIp(ipToNumber(ip)), ip);
  assert.equal(ipToNumber('255.255.255.255'), 4294967295);
  for (const ip of ['', '192.168.1', '192.168.1.1/24', '-1.0.0.0', '1.2.3.256', '1.2.3.4x']) assert.throws(() => ipToNumber(ip));
  assert.throws(() => numberToIp(-1));
  assert.throws(() => numberToIp(4294967296));
});

test('CIDR and contiguous decimal masks are equivalent', () => {
  for (let p = 0; p <= 32; p++) {
    const mask = numberToIp(2 ** 32 - 2 ** (32 - p));
    assert.equal(parsePrefix(mask), p);
    assert.equal(parsePrefix(`/${p}`), p);
  }
  for (const mask of ['255.0.255.0', '255.255.255.1', '/33', '-1', '', '24.0']) assert.throws(() => parsePrefix(mask));
});

test('subnetting separates class assumptions from the actual mask', () => {
  const a = subnet('10.20.2.255', 16);
  assert.deepEqual([a.network, a.broadcast, a.first, a.last, a.hosts], ['10.20.0.0', '10.20.255.255', '10.20.0.1', '10.20.255.254', 65534]);
  assert.notEqual(a.broadcast, '10.20.2.255');
  const b = subnet('192.168.10.223', '255.255.255.192');
  assert.deepEqual([b.network, b.broadcast, b.total, b.hosts], ['192.168.10.192', '192.168.10.255', 64, 62]);
});

test('additional bits enumerate the original block and identify the current subnetwork', () => {
  const s = subnet('10.32.130.20', 16, 2);
  assert.equal(s.prefix, 18);
  assert.equal(s.mask, '255.255.192.0');
  assert.equal(s.baseNetwork, '10.32.0.0');
  assert.equal(s.network, '10.32.128.0');
  assert.equal(s.subnetCount, 4);
  assert.deepEqual(s.subnets.map(x => x.network), ['10.32.0.0', '10.32.64.0', '10.32.128.0', '10.32.192.0']);
  assert.equal(s.subnets.at(-1).last, '10.32.255.254');
  assert.throws(() => subnet('10.0.0.1', 24, 9));
});

test('/0 uses unsigned arithmetic; huge subdivision is capped for display', () => {
  const zero = subnet('255.255.255.254', 0);
  assert.deepEqual([zero.network, zero.broadcast, zero.total], ['0.0.0.0', '255.255.255.255', 4294967296]);
  const all = subnet('10.1.2.3', 0, 32);
  assert.equal(all.subnetCount, 4294967296);
  assert.equal(all.subnets.length, 256);
  assert.equal(all.truncated, true);
});

test('/31 and /32 explicitly support the point-to-point and single-host exceptions', () => {
  const p2p = subnet('192.0.2.3', 31);
  assert.deepEqual([p2p.network, p2p.first, p2p.last, p2p.hosts, p2p.broadcast], ['192.0.2.2', '192.0.2.2', '192.0.2.3', 2, null]);
  const host = subnet('255.255.255.255', 32);
  assert.deepEqual([host.network, host.first, host.last, host.hosts, host.broadcast], ['255.255.255.255', '255.255.255.255', '255.255.255.255', 1, null]);
});

test('fragmentation distinguishes payload, total length, raw offset and byte offset', () => {
  const f = fragment(1508, 1500);
  assert.deepEqual(f.map(x => [x.data, x.total, x.offset, x.offsetBytes, x.mf]), [[1480, 1500, 0, 0, 1], [8, 28, 185, 1480, 0]]);
  const g = fragment(2028, 600);
  assert.deepEqual(g.map(x => x.data), [576, 576, 576, 280]);
  assert.deepEqual(g.map(x => x.offset), [0, 72, 144, 216]);
  assert.deepEqual(g.map(x => x.total), [596, 596, 596, 300]);
});

test('the last fragment may use non-aligned MTU capacity', () => {
  // A naive min(alignedCapacity, remaining) algorithm incorrectly creates 3 fragments.
  const f = fragment(1175, 600);
  assert.deepEqual(f.map(x => [x.data, x.total, x.offset, x.mf]), [[576, 596, 0, 1], [579, 599, 72, 0]]);
});

test('DF, exact MTU, options-sized headers, empty data, and invalid inputs', () => {
  assert.deepEqual(fragment(1500, 1500, 20, true).map(x => [x.total, x.df, x.mf]), [[1500, 1, 0]]);
  assert.throws(() => fragment(1501, 1500, 20, true), /DF=1/);
  assert.equal(fragment(20, 1500)[0].data, 0);
  assert.deepEqual(fragment(124, 68, 60).map(x => x.data), [8, 8, 8, 8, 8, 8, 8, 8]);
  for (const args of [[19,1500],[65536,1500],[1500,19],[100,100,21],[100,100,64],[100,27]]) assert.throws(() => fragment(...args));
});

test('fragmentation conserves payload and satisfies every boundary across many cases', () => {
  for (const header of [20, 24, 40, 60]) for (const mtu of [68, 101, 576, 600, 1500]) for (const total of [header, header+1, 577, 1175, 1508, 4000, 65535]) {
    const f = fragment(total, mtu, header);
    assert.equal(f.reduce((sum, x) => sum + x.data, 0), total - header);
    let accumulated = 0;
    f.forEach((x, i) => {
      assert.ok(x.total <= mtu);
      assert.equal(x.total, x.data + header);
      assert.equal(x.offset * 8, accumulated);
      assert.equal(x.offsetBytes, accumulated);
      assert.equal(x.mf, i < f.length - 1 ? 1 : 0);
      if (x.mf) assert.equal(x.data % 8, 0);
      accumulated += x.data;
    });
  }
});

test('course RTT statistics use sample deviation and guard zero mean', () => {
  assert.deepEqual(stats([10,20,30]), {mean:20,sd:10,cv:50});
  assert.deepEqual(stats([0,0]), {mean:0,sd:0,cv:null});
  assert.deepEqual(stats([5,5,5]), {mean:5,sd:0,cv:0});
  for (const values of [[],[5],[1,-1],[1,NaN],[1,Infinity],['1',2]]) assert.throws(() => stats(values));
});

test('ARP local, remote and cache scenarios keep the correct layers and counts', () => {
  const local = arpScenario('local');
  assert.equal(local.length,4);
  assert.equal(local[0].ethDst,'ff:ff:ff:ff:ff:ff');
  assert.equal(local[0].arp.targetIP,'192.168.10.20');
  assert.equal(local[0].ipDst,undefined);
  assert.deepEqual(local.slice(2).map(p=>p.icmpType),[8,0]);
  assert.equal(arpScenario('local',true).length,2);
  const remote = arpScenario('remote');
  assert.equal(remote.length,8);
  assert.deepEqual(remote.filter(p=>p.arp?.op===1).map(p=>p.arp.targetIP),['192.168.10.1','192.168.20.20']);
  assert.deepEqual(remote.filter(p=>p.icmpType===8).map(p=>[p.ipSrc,p.ipDst,p.ttl]),[['192.168.10.10','192.168.20.20',64],['192.168.10.10','192.168.20.20',63]]);
  assert.equal(arpScenario('remote',true).length,4);
  assert.equal(arpScenario('remote',true).filter(p=>p.arp).length,0);
});

test('a ping to the other router interface is delivered locally even with TTL one', () => {
  const packets = arpScenario('router');
  assert.equal(packets.length,4);
  const request = packets[2];
  assert.equal(request.ipDst,'192.168.20.1');
  assert.equal(request.ethDst,'02:00:00:00:10:01');
  assert.equal(request.ttl,1);
  assert.equal(packets[3].icmpType,0);
  assert.equal(packets[3].ipSrc,'192.168.20.1');
  assert.ok(packets.every(p=>!p.ethSrc.startsWith('02:00:00:00:20')));
});

test('failed ARP emits no IPv4 packet and no invented remote ICMP error', () => {
  for (const cache of [false,true]) {
    const packets = arpScenario('failed',cache);
    assert.equal(packets.length,3);
    assert.ok(packets.every(p=>p.arp?.op===1));
    assert.ok(packets.every(p=>p.ipSrc===undefined && p.icmpType===undefined));
  }
  assert.throws(()=>arpScenario('unknown'));
});

test('display filters distinguish ARP addresses from IPv4 header addresses', () => {
  const p=arpScenario('remote');
  assert.equal(filterPackets(p,'arp').length,4);
  assert.equal(filterPackets(p,'ip').length,4);
  assert.equal(filterPackets(p,'icmp and icmp.type == 8').length,2);
  assert.equal(filterPackets(p,'arp and arp.src.proto_ipv4 == 192.168.10.10').length,1);
  assert.equal(filterPackets(p,'arp and ip.src == 192.168.10.10').length,0);
  assert.equal(filterPackets(p,'eth.dst == FF:FF:FF:FF:FF:FF').length,2);
  assert.equal(filterPackets(p,'ip.src != 192.168.10.10').length,2);
});

test('display logical precedence, field existence, address inequality and parentheses', () => {
  const p=arpScenario('local');
  assert.equal(filterPackets(p,'arp or icmp and icmp.type == 8').length,3);
  assert.equal(filterPackets(p,'(arp or icmp) and not icmp.type == 8').length,3);
  assert.equal(filterPackets(p,'not (arp or icmp)').length,0);
  assert.equal(filterPackets(p,'eth and icmp.type').length,2);
  assert.equal(filterPackets(p,'ip.addr == 192.168.10.10').length,2);
  assert.equal(filterPackets(p,'ip.addr != 192.168.10.10').length,0);
  assert.equal(filterPackets(p,'not ip.addr == 192.168.10.10').length,2);
  assert.equal(filterPackets(p,'icmp.code == 0').length,2);
  assert.equal(filterPackets(p,'icmp && ip.proto == 1 && ip.ttl == 64').length,2);
  assert.equal(filterPackets(p,'arp.opcode == 1 || arp.opcode == 2').length,2);
  assert.equal(filterPackets(p,'!arp && (icmp.type == 0 || icmp.type == 8)').length,2);
  assert.equal(filterPackets(p,'').length,p.length);
  assert.notEqual(filterPackets(p,''),p);
});

test('filter parser rejects unsupported syntax rather than evaluating JavaScript', () => {
  const packets=arpScenario('local');
  for (const input of ['ip and','(ip','ip)','ip.src ==','ip.src = 1.2.3.4','tcp','ip.ttl == 256','host 1.2.3.4','arp.opcode == 65536','ip or globalThis','ip; alert(1)','ip.src == 999.1.1.1','icmp.type == 256','eth.dst == ff:ff','constructor == 1','__proto__','ip &&','ip contains abcd','ip.src == 10.1.1.0/24']) assert.throws(()=>filterPackets(packets,input),input);
  assert.throws(()=>filterPackets(packets,'not '.repeat(500)+'ip'));
});
